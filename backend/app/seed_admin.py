"""CLI utility to create or promote an administrator user in MongoDB Atlas.

Usage (from backend/):
    python -m app.seed_admin
"""

import getpass
from app.config import get_settings
from app.database import close_mongo_client, get_db
from app.models.common import utc_now
from app.models.user import USERS_COLLECTION
from app.services.security import hash_password


def seed_admin() -> None:
    """Create an admin account or promote an existing user to admin."""
    settings = get_settings()
    name = settings.admin_name or input("Admin name [System Admin]: ").strip() or "System Admin"
    email = (settings.admin_email or input("Admin email: ").strip()).lower()
    if not email:
        raise SystemExit("Admin email is required.")

    password = settings.admin_password or getpass.getpass("Admin password (min 6 chars): ")
    if len(password) < 6:
        raise SystemExit("Admin password must be at least 6 characters.")

    db = get_db()
    users = db[USERS_COLLECTION]
    existing = users.find_one({"email": email})
    if existing:
        users.update_one(
            {"_id": existing["_id"]},
            {
                "$set": {
                    "name": name,
                    "role": "admin",
                    "password_hash": hash_password(password),
                }
            },
        )
        print(f"Updated existing user '{email}' to admin role.")
    else:
        users.insert_one(
            {
                "name": name,
                "email": email,
                "password_hash": hash_password(password),
                "role": "admin",
                "created_at": utc_now(),
            }
        )
        print(f"Created admin user '{email}'.")

    close_mongo_client()


if __name__ == "__main__":
    seed_admin()
