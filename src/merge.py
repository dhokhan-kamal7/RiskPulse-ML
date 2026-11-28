from config import Config
from ingest import connect_to_db


def merge_staging_to_warehouse(config: Config):
    print("[INFO] Starting merge...")

    conn = connect_to_db(config)
    cursor = conn.cursor()

    columns = """
        category, amt, gender, street, city, state, zip,
        lat, long, city_pop, job, merch_lat, merch_long,
        trans_month, trans_day, trans_hour, age, is_fraud
    """

    try:
        query = f"""
            INSERT INTO {config.PROCESSED_TABLE} ({columns})
            SELECT {columns}
            FROM {config.STAGING_TABLE};
        """

        cursor.execute(query)
        conn.commit()

        print(f"[INFO] Successfully inserted {cursor.rowcount} rows.")

    except Exception as e:
        print(f"[ERROR] Merge failed: {e}")
        conn.rollback()

    finally:
        cursor.close()
        conn.close()


if __name__ == "__main__":
    conf = Config()
    merge_staging_to_warehouse(conf)