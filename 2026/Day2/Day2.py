from pathlib import Path
from typing import Counter


def part1() -> None:
    data_path = Path(__file__).with_name("day2_data")
    waypointsMap = {"r": 0, "o": 1, "y": 2, "g": 3, "b": 4, "v": 5}
    instructions = data_path.read_text(encoding="utf-8").strip()

    total = 0
    first_instruction = "r"
    for index in range(len(instructions)):
        second_instruction = instructions[index]
        difference =  waypointsMap[second_instruction] - waypointsMap[first_instruction]
        if difference <= 0:
            difference += 6
        total += difference
        first_instruction = second_instruction

    print(f"\nTotal distance traveled: {total}")

def part2() -> None:
    data_path = Path(__file__).with_name("day2_data")
    waypointsMap = {"r": 0, "o": 1, "y": 2, "g": 3, "b": 4, "v": 5}
    maxDistMap = {"r": ["r", "v", "b", "g", "y", "o"], 
                  "o": ["o", "r", "v", "b", "g", "y"], 
                  "y": ["y", "o", "r", "v", "b", "g"], 
                  "g": ["g", "y", "o", "r", "v", "b"], 
                  "b": ["b", "g", "y", "o", "r", "v"], 
                  "v": ["v", "b", "g", "y", "o", "r"]
                  }
    instructionsMap = Counter(list(data_path.read_text(encoding="utf-8").strip()))
    
    total = 0
    first_instruction = "r"
    while not isLastInstruction(first_instruction, instructionsMap, maxDistMap):
        destinations = maxDistMap[first_instruction]
        for destination in destinations:
            if instructionsMap[destination] > 0:
                difference = waypointsMap[destination] - waypointsMap[first_instruction]
                if difference <= 0:
                    difference += 6
                total += difference
                first_instruction = destination
                instructionsMap[destination] -= 1
                break
    print(f"\nTotal distance traveled: {total}")

def isLastInstruction(instruction: str, instructionsMap: Counter, maxDistMap: dict) -> bool:
    destinations = maxDistMap[instruction]
    for destination in destinations:
        if instructionsMap[destination] > 0:
            return False

    return True
    

if __name__ == "__main__":
    part1()
    part2()