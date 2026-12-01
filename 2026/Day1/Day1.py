from collections import Counter
from pathlib import Path


def main1() -> None:
    data_path = Path(__file__).with_name("day1_data")

    with data_path.open(encoding="utf-8") as data_file:
        id_frequencies = Counter(
            int(line.strip())
            for line in data_file
            if line.strip()
        )

    product = 1
    for id_, frequency in id_frequencies.most_common(3):
        product *= id_

    print(f"\nProduct of the top 3 most frequent IDs: {product}")

    product = 1
    for id_, frequency in sorted(
    id_frequencies.items(),
    key=lambda item: (item[1], item[0])
)[:3]:
        product *= id_

    print(f"\nProduct of the bottom 3 least frequent IDs: {product}")

if __name__ == "__main__":
    main1()