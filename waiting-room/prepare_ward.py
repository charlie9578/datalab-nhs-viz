"""Build a reproducible fictional visit cohort from the published Glasgow extracts."""
import calendar
import csv
import json
import random
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).parent
SOURCE = ROOT / "simulation-data/glasgow-royal-infirmary-2026-06-01"
WEEK_MINUTES = 7 * 24 * 60


def records(name):
    with (SOURCE / name).open(encoding="utf-8-sig", newline="") as stream:
        return list(csv.DictReader(stream))


def allocate(weights, count):
    """Round quotas by largest remainder while preserving the requested total."""
    total = sum(weights.values())
    quotas = {key: weight * count / total for key, weight in weights.items()}
    allocated = Counter({key: int(quota) for key, quota in quotas.items()})
    by_remainder = sorted(quotas, key=lambda key: quotas[key] - allocated[key], reverse=True)
    allocated.update(by_remainder[:count - allocated.total()])
    return list(allocated.elements())


def counts(rows, field):
    result = Counter()
    for row in rows:
        result[row[field] or "Not recorded"] += int(row["NumberOfAttendances"])
    return result


def grouped_counts(rows, *fields):
    result = {}
    for row in rows:
        key = tuple(row[field] or "Not recorded" for field in fields)
        group = result.setdefault(row["Age"], Counter())
        group[key[0] if len(key) == 1 else key] += int(row["NumberOfAttendances"])
    return result


def build():
    randomizer = random.Random(10720260607)
    weekly, = records("weekly-activity.csv")
    total, over4, over8, over12 = (
        int(weekly[field]) for field in ("NumberOfAttendancesEpisode", "NumberOver4HoursEpisode",
                                        "NumberOver8HoursEpisode", "NumberOver12HoursEpisode")
    )
    expected = [total - over4, over4 - over8, over8 - over12, over12]
    bands = [band for band, count in enumerate(expected) for _ in range(count)]
    randomizer.shuffle(bands)

    days_in_june = Counter(calendar.weekday(2026, 6, day) for day in range(1, 31))
    weekdays = {name: index for index, name in enumerate(calendar.day_name)}
    hourly_weights = Counter()
    for row in records("arrival-hour-by-weekday.csv"):
        day, hour = weekdays[row["Day"]], int(row["Hour"][:2])
        hourly_weights[day * 24 + hour] += int(row["NumberOfAttendances"]) / days_in_june[day]
    slots = allocate(dict(sorted(hourly_weights.items())), total)
    arrivals = sorted(hour * 60 + randomizer.randrange(60) for hour in slots)

    referrals = records("referral-by-age.csv")
    discharges = records("discharge-by-age.csv")
    demographics = grouped_counts(records("board-demographics.csv"), "Sex", "Deprivation")
    referrals_by_age = grouped_counts(referrals, "Referral")
    discharges_by_age = grouped_counts(discharges, "Discharge")
    ages = counts(referrals, "Age")
    if ages != counts(discharges, "Age"):
        raise ValueError("June age counts differ between referral and discharge extracts")
    profiles = []
    for age, count in Counter(allocate(ages, total)).items():
        key = "" if age == "Not recorded" else age
        columns = [allocate(source[key], count) for source in (
            referrals_by_age, discharges_by_age, demographics
        )]
        for column in columns:
            randomizer.shuffle(column)
        profiles.extend((age, sex, deprivation, referral, discharge)
                        for referral, discharge, (sex, deprivation) in zip(*columns))
    randomizer.shuffle(profiles)

    visits = []
    duration_ranges = [(35, 240), (241, 480), (481, 720), (721, 1440)]
    for identifier, (arrival, band, profile) in enumerate(zip(arrivals, bands, profiles), 1):
        minutes = randomizer.randint(*duration_ranges[band])
        registered = arrival + randomizer.randint(4, 12)
        treated = registered + max(4, round((minutes - (registered - arrival)) * randomizer.uniform(.25, .8)))
        visits.append(dict(id=identifier, arrival=arrival, registered=registered, treated=treated,
                           departure=arrival+minutes, band=band, age=profile[0], sex=profile[1],
                           deprivation=profile[2], referral=profile[3], discharge=profile[4]))
    assert len(visits) == total and sum(expected) == total
    assert [Counter(visit["band"] for visit in visits)[i] for i in range(4)] == expected
    assert all(0 <= v["arrival"] < WEEK_MINUTES and v["arrival"] < v["registered"]
               < v["treated"] < v["departure"] for v in visits)
    assert Counter(visit["arrival"] // 60 for visit in visits) == Counter(slots)
    payload = dict(visits=visits, bands=expected, weekMinutes=WEEK_MINUTES)
    (ROOT / "dist/ward-data.js").write_text(
        "window.wardData = " + json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + ";\n",
        encoding="utf-8"
    )
    print(f"Generated {len(visits):,} visits with duration bands {expected}")


if __name__ == "__main__":
    build()
