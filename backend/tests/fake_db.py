"""In-memory MongoDB collection double supporting atomic find_one_and_update and unique indexes."""

from copy import deepcopy
from datetime import datetime
import re
from typing import Any, Optional
from bson import ObjectId
from pymongo import ASCENDING, ReturnDocument
from pymongo.errors import DuplicateKeyError
from app.models.common import ensure_utc


class InsertOneResult:
    """Minimal insert_one result double."""

    def __init__(self, inserted_id: ObjectId) -> None:
        self.inserted_id = inserted_id


class DeleteResult:
    """Minimal delete_one result double."""

    def __init__(self, deleted_count: int) -> None:
        self.deleted_count = deleted_count


class UpdateResult:
    """Minimal update_one result double."""

    def __init__(self, matched_count: int, modified_count: int) -> None:
        self.matched_count = matched_count
        self.modified_count = modified_count


def _normalize_value(value: Any) -> Any:
    if isinstance(value, datetime):
        return ensure_utc(value)
    return value


def _matches_filter(doc: dict[str, Any], filt: dict[str, Any]) -> bool:
    for key, condition in filt.items():
        doc_val = _normalize_value(doc.get(key))
        if isinstance(condition, dict):
            for op, target in condition.items():
                norm_target = _normalize_value(target)
                if op == "$gt" and not (doc_val is not None and doc_val > norm_target):
                    return False
                if op == "$gte" and not (doc_val is not None and doc_val >= norm_target):
                    return False
                if op == "$lt" and not (doc_val is not None and doc_val < norm_target):
                    return False
                if op == "$lte" and not (doc_val is not None and doc_val <= norm_target):
                    return False
                if op == "$ne" and not (doc_val != norm_target):
                    return False
                if op == "$regex":
                    flags = re.IGNORECASE if condition.get("$options") == "i" else 0
                    if not isinstance(doc_val, str) or not re.search(target, doc_val, flags):
                        return False
        else:
            if doc_val != _normalize_value(condition):
                return False
    return True


class FakeCursor:
    """Minimal sortable PyMongo cursor double."""

    def __init__(self, docs: list[dict[str, Any]]) -> None:
        self._docs = docs

    def sort(self, field: str, direction: int = ASCENDING) -> "FakeCursor":
        reverse = direction < 0
        self._docs.sort(key=lambda item: _normalize_value(item[field]), reverse=reverse)
        return self

    def __iter__(self):
        return iter(self._docs)


class FakeCollection:
    """In-memory collection supporting PyMongo CRUD and atomic updates."""

    def __init__(self, unique_fields: Optional[list[str]] = None) -> None:
        self._docs: list[dict[str, Any]] = []
        self._unique_fields = set(unique_fields or [])

    def create_index(self, keys, unique: bool = False, **_kwargs) -> None:
        if unique:
            for field, _ in keys:
                self._unique_fields.add(field)

    def _check_unique(self, candidate: dict[str, Any], exclude_id: Optional[ObjectId] = None) -> None:
        for field in self._unique_fields:
            if field not in candidate:
                continue
            for doc in self._docs:
                if exclude_id is not None and doc["_id"] == exclude_id:
                    continue
                if doc.get(field) == candidate.get(field):
                    raise DuplicateKeyError(f"Duplicate key for {field}")

    def insert_one(self, doc: dict[str, Any]) -> InsertOneResult:
        stored = deepcopy(doc)
        if "_id" not in stored:
            stored["_id"] = ObjectId()
        self._check_unique(stored)
        self._docs.append(stored)
        return InsertOneResult(stored["_id"])

    def find_one(self, filt: dict[str, Any]) -> Optional[dict[str, Any]]:
        for doc in self._docs:
            if _matches_filter(doc, filt):
                return deepcopy(doc)
        return None

    def find(self, filt: dict[str, Any]) -> FakeCursor:
        matched = [deepcopy(doc) for doc in self._docs if _matches_filter(doc, filt)]
        return FakeCursor(matched)

    def find_one_and_update(
        self,
        filt: dict[str, Any],
        update: dict[str, Any],
        return_document: Any = ReturnDocument.BEFORE,
    ) -> Optional[dict[str, Any]]:
        for idx, doc in enumerate(self._docs):
            if not _matches_filter(doc, filt):
                continue
            before = deepcopy(doc)
            updated = deepcopy(doc)
            if "$set" in update:
                for key, value in update["$set"].items():
                    updated[key] = deepcopy(value)
            if "$inc" in update:
                for key, delta in update["$inc"].items():
                    updated[key] = updated.get(key, 0) + delta
            self._check_unique(updated, exclude_id=updated["_id"])
            self._docs[idx] = updated
            return deepcopy(updated if return_document == ReturnDocument.AFTER else before)
        return None

    def update_one(self, filt: dict[str, Any], update: dict[str, Any]) -> UpdateResult:
        res = self.find_one_and_update(filt, update, return_document=ReturnDocument.AFTER)
        count = 1 if res is not None else 0
        return UpdateResult(count, count)

    def delete_one(self, filt: dict[str, Any]) -> DeleteResult:
        for idx, doc in enumerate(self._docs):
            if _matches_filter(doc, filt):
                del self._docs[idx]
                return DeleteResult(1)
        return DeleteResult(0)


class FakeDatabase:
    """In-memory database container mimicking PyMongo Database subscripting."""

    def __init__(self) -> None:
        self._collections: dict[str, FakeCollection] = {
            "users": FakeCollection(unique_fields=["email"]),
            "events": FakeCollection(unique_fields=["event_code"]),
            "bookings": FakeCollection(),
        }

    def __getitem__(self, name: str) -> FakeCollection:
        if name not in self._collections:
            self._collections[name] = FakeCollection()
        return self._collections[name]
