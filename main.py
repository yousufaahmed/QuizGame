import random
from questions import questions
k = 1
t = 0
score = 0
scores = [100, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400, 795300]
easy_qs = [q for q in questions if q["difficulty"] == "easy"]
medium_qs = [q for q in questions if q["difficulty"] == "medium"]
hard_qs = [q for q in questions if q["difficulty"] == "hard"]

game_questions = (
    random.sample(easy_qs, 4) +
    random.sample(medium_qs, 4) +
    random.sample(hard_qs, 4)
    )

print("Welcome to Who Wants to be a Millionare! ")
start = input("Please type y/n if you want to play: ")

if start == "y":
    for i in game_questions:
        print(f"\nQuestion {k}:")
        print(i["question"], "(Difficulty:", i["difficulty"]+ ")")
        for option in i["options"]:
            print(option)
        answer = input("\nYour answer (A/B/C/D): ").upper()
        if answer == i["answer"]:
            score = score + scores[t]
            print("Correct! Your new score is:", score)
            k+=1
            t+=1
        else:
            print(f"Wrong! The correct answer was {i['answer']}!")
            print("Sorry, you lost! Better luck next time.")
            break
    if score == 1000000:
        print("Congrats! You have become a millionaire!")
    if score != 1000000:
        print("Your final score was:", score)


else:
    print("Goodbye!")