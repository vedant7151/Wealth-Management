from prisma import Prisma


def clear():
    db = Prisma()
    db.connect()
    try:
        # Detach append-only AuditLog rows from briefings being cleared, then
        # truncate all briefing-dependent tables together so Postgres satisfies
        # every foreign key while keeping ClientProfile and AuditLog intact.
        db.execute_raw('UPDATE "AuditLog" SET "briefingId" = NULL WHERE "briefingId" IS NOT NULL;')
        db.execute_raw(
            'TRUNCATE TABLE "Citation", "BriefingRevision", "DeliveryLog", "Briefing", "SearchCache" RESTART IDENTITY;'
        )
        print(
            "Successfully cleared Briefing, Citation, BriefingRevision, DeliveryLog, and SearchCache. "
            "ClientProfile and AuditLog rows were kept."
        )
    except Exception as e:
        print(f"Error clearing tables: {e}")
    finally:
        db.disconnect()


if __name__ == "__main__":
    clear()
