"""
Dataset Manager
Auto-generates, labels, and saves structured datasets to MongoDB + local CSV/JSON.
Syncs to MongoDB Atlas for cloud backup.
"""
import os, json, csv, logging
from datetime import datetime
from pathlib import Path

logger = logging.getLogger("mindguard.dataset")
DATASETS_DIR = Path(__file__).parent.parent / "datasets"


class DatasetManager:
    def __init__(self, collection_name: str):
        self.collection_name = collection_name
        self._dir = DATASETS_DIR / "processed" / collection_name
        self._dir.mkdir(parents=True, exist_ok=True)
        self._json_path = self._dir / f"{collection_name}.json"
        self._csv_path  = self._dir / f"{collection_name}.csv"
        self._records: list = self._load_existing()
        self._db = None
        self._try_connect_mongo()

    def _try_connect_mongo(self):
        try:
            from pymongo import MongoClient
            uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017/mindguard")
            client = MongoClient(uri, serverSelectionTimeoutMS=3000)
            client.server_info()
            self._db = client["mindguard"][f"dataset_{self.collection_name}"]
            logger.info(f"Dataset '{self.collection_name}' connected to MongoDB")
        except Exception as e:
            logger.warning(f"MongoDB unavailable for datasets ({e}). Using local storage.")

    def _load_existing(self) -> list:
        if self._json_path.exists():
            try:
                with open(self._json_path, "r") as f:
                    return json.load(f)
            except Exception:
                pass
        return []

    def save(self, record: dict) -> dict:
        enriched = {
            "_id_str": f"{self.collection_name}_{len(self._records)+1:06d}",
            "collection": self.collection_name,
            "timestamp": datetime.utcnow().isoformat(),
            "version": "1.0",
            **record,
        }
        self._records.append(enriched)
        self._persist_local(enriched)
        if self._db is not None:
            try:
                self._db.insert_one({**enriched})
            except Exception as e:
                logger.debug(f"MongoDB insert failed: {e}")
        return enriched

    def _persist_local(self, record: dict):
        # Append to JSON
        try:
            with open(self._json_path, "w") as f:
                json.dump(self._records, f, indent=2, default=str)
        except Exception as e:
            logger.error(f"JSON write error: {e}")

        # Append to CSV
        try:
            write_header = not self._csv_path.exists()
            with open(self._csv_path, "a", newline="") as f:
                writer = csv.DictWriter(f, fieldnames=record.keys(), extrasaction="ignore")
                if write_header:
                    writer.writeheader()
                # Flatten nested dicts for CSV
                flat = {k: (json.dumps(v) if isinstance(v, (dict, list)) else v) for k, v in record.items()}
                writer.writerow(flat)
        except Exception as e:
            logger.error(f"CSV write error: {e}")

    def get_all(self) -> list:
        return self._records

    def get_stats(self) -> dict:
        if not self._records:
            return {"count": 0}
        labels = [r.get("label") for r in self._records if r.get("label")]
        from collections import Counter
        return {
            "count": len(self._records),
            "label_distribution": dict(Counter(labels)),
            "latest": self._records[-1].get("timestamp") if self._records else None,
        }
