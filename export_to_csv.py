import sqlite3
import csv

def main():
    db_path = "shop.db"
    
    # Tables to export
    tables = [("customers", "customers.csv"), ("shipments", "shipments.csv")]
    
    try:
        conn = sqlite3.connect(db_path)
        cursor = conn.cursor()
        
        for table_name, csv_path in tables:
            print(f"Exporting {table_name} to {csv_path}...")
            cursor.execute(f"SELECT * FROM {table_name}")
            rows = cursor.fetchall()
            
            headers = [desc[0] for desc in cursor.description]
            
            with open(csv_path, 'w', newline='', encoding='utf-8') as f:
                writer = csv.writer(f)
                writer.writerow(headers)
                writer.writerows(rows)
                
            print(f"Successfully exported {len(rows)} rows to {csv_path}")
            
    except sqlite3.Error as e:
        print(f"SQLite error: {e}")
    except Exception as e:
        print(f"Error: {e}")
    finally:
        if 'conn' in locals():
            conn.close()

if __name__ == "__main__":
    main()
