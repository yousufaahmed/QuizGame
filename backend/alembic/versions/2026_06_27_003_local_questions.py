"""Create questions table and seed local trivia bank.

Revision ID: 003_local_questions
Revises: 002_user_stats
Create Date: 2026-06-27
"""

import json
import uuid as _uuid

import sqlalchemy as sa
from alembic import op

revision = "003_local_questions"
down_revision = "002_user_stats"
branch_labels = None
depends_on = None

# ── Seed data: (question_text, correct_answer, [wrong1, wrong2, wrong3], category, difficulty)
_SEED: list[tuple] = [
    # ── General Knowledge — easy ──────────────────────────────────────────────
    ("How many colors are in a rainbow?", "7", ["5", "6", "8"], "General Knowledge", "easy"),
    ("What is the largest ocean on Earth?", "Pacific Ocean", ["Atlantic Ocean", "Indian Ocean", "Arctic Ocean"], "General Knowledge", "easy"),
    ("How many days are in a leap year?", "366", ["364", "365", "367"], "General Knowledge", "easy"),
    ("What is the chemical symbol for gold?", "Au", ["Ag", "Fe", "Pb"], "General Knowledge", "easy"),
    ("What is the fastest land animal?", "Cheetah", ["Lion", "Leopard", "Gazelle"], "General Knowledge", "easy"),
    ("How many continents are there on Earth?", "7", ["5", "6", "8"], "General Knowledge", "easy"),
    ("What is the capital of France?", "Paris", ["Lyon", "Marseille", "Nice"], "General Knowledge", "easy"),
    ("How many sides does a hexagon have?", "6", ["5", "7", "8"], "General Knowledge", "easy"),
    # ── General Knowledge — medium ────────────────────────────────────────────
    ("What is the capital of Australia?", "Canberra", ["Sydney", "Melbourne", "Perth"], "General Knowledge", "medium"),
    ("Who painted the Mona Lisa?", "Leonardo da Vinci", ["Michelangelo", "Raphael", "Rembrandt"], "General Knowledge", "medium"),
    ("What is the smallest country in the world by area?", "Vatican City", ["Monaco", "San Marino", "Liechtenstein"], "General Knowledge", "medium"),
    ("What is the most spoken language in the world?", "Mandarin Chinese", ["English", "Spanish", "Hindi"], "General Knowledge", "medium"),
    ("How many bones are in the adult human body?", "206", ["186", "196", "226"], "General Knowledge", "medium"),
    ("What is the hardest natural substance?", "Diamond", ["Quartz", "Platinum", "Ruby"], "General Knowledge", "medium"),
    # ── General Knowledge — hard ──────────────────────────────────────────────
    ("What element has the atomic number 79?", "Gold", ["Silver", "Platinum", "Copper"], "General Knowledge", "hard"),
    ("What is the approximate distance from Earth to the Moon?", "384,400 km", ["150,000 km", "1,000,000 km", "2,400,000 km"], "General Knowledge", "hard"),
    # ── Science & Nature — easy ───────────────────────────────────────────────
    ("What gas do plants absorb during photosynthesis?", "Carbon dioxide", ["Oxygen", "Nitrogen", "Hydrogen"], "Science & Nature", "easy"),
    ("What is the powerhouse of the cell?", "Mitochondria", ["Nucleus", "Ribosome", "Cell membrane"], "Science & Nature", "easy"),
    ("What is H2O?", "Water", ["Hydrogen peroxide", "Hydrochloric acid", "Ammonia"], "Science & Nature", "easy"),
    ("How many planets are in our solar system?", "8", ["7", "9", "10"], "Science & Nature", "easy"),
    ("What is the closest star to Earth?", "The Sun", ["Proxima Centauri", "Sirius", "Betelgeuse"], "Science & Nature", "easy"),
    # ── Science & Nature — medium ─────────────────────────────────────────────
    ("What is the most abundant gas in Earth's atmosphere?", "Nitrogen", ["Oxygen", "Carbon dioxide", "Argon"], "Science & Nature", "medium"),
    ("What is the speed of light (approximately)?", "300,000 km/s", ["150,000 km/s", "200,000 km/s", "450,000 km/s"], "Science & Nature", "medium"),
    ("What is the largest organ in the human body?", "Skin", ["Liver", "Brain", "Intestine"], "Science & Nature", "medium"),
    ("What type of animal is a Komodo dragon?", "Lizard", ["Snake", "Crocodile", "Gecko"], "Science & Nature", "medium"),
    ("What is the chemical symbol for iron?", "Fe", ["Ir", "In", "Fm"], "Science & Nature", "medium"),
    ("How many chambers does the human heart have?", "4", ["2", "3", "6"], "Science & Nature", "medium"),
    # ── Science & Nature — hard ───────────────────────────────────────────────
    ("What is the atomic number of uranium?", "92", ["88", "94", "90"], "Science & Nature", "hard"),
    ("What is the process where a gas turns directly into a solid?", "Deposition", ["Sublimation", "Condensation", "Crystallization"], "Science & Nature", "hard"),
    # ── History — easy ────────────────────────────────────────────────────────
    ("Who was the first person to walk on the Moon?", "Neil Armstrong", ["Buzz Aldrin", "Yuri Gagarin", "John Glenn"], "History", "easy"),
    ("In what year did World War II end?", "1945", ["1943", "1944", "1946"], "History", "easy"),
    ("What was the name of the ship that sank in 1912?", "Titanic", ["Lusitania", "Britannic", "Olympic"], "History", "easy"),
    ("Which country was Nelson Mandela president of?", "South Africa", ["Zimbabwe", "Nigeria", "Kenya"], "History", "easy"),
    # ── History — medium ──────────────────────────────────────────────────────
    ("In what year did the Berlin Wall fall?", "1989", ["1987", "1990", "1991"], "History", "medium"),
    ("Which empire did Julius Caesar lead?", "Roman Empire", ["Greek Empire", "Ottoman Empire", "Persian Empire"], "History", "medium"),
    ("In what year did World War I begin?", "1914", ["1912", "1916", "1918"], "History", "medium"),
    ("Which country was the first to give women the right to vote?", "New Zealand", ["United States", "United Kingdom", "France"], "History", "medium"),
    ("What was the name of the first artificial satellite launched into space?", "Sputnik 1", ["Explorer 1", "Luna 1", "Vostok 1"], "History", "medium"),
    # ── History — hard ────────────────────────────────────────────────────────
    ("In what year was the Magna Carta signed?", "1215", ["1066", "1099", "1348"], "History", "hard"),
    ("Which ancient civilization built Machu Picchu?", "Inca", ["Aztec", "Maya", "Olmec"], "History", "hard"),
    # ── Geography — easy ─────────────────────────────────────────────────────
    ("What is the longest river in the world?", "Nile", ["Amazon", "Mississippi", "Yangtze"], "Geography", "easy"),
    ("What is the tallest mountain in the world?", "Mount Everest", ["K2", "Mont Blanc", "Kilimanjaro"], "Geography", "easy"),
    ("What is the capital of Japan?", "Tokyo", ["Osaka", "Kyoto", "Hiroshima"], "Geography", "easy"),
    ("What is the largest country by area?", "Russia", ["Canada", "China", "USA"], "Geography", "easy"),
    # ── Geography — medium ────────────────────────────────────────────────────
    ("What is the capital of Brazil?", "Brasília", ["São Paulo", "Rio de Janeiro", "Salvador"], "Geography", "medium"),
    ("Which country has the most natural lakes?", "Canada", ["Russia", "Finland", "USA"], "Geography", "medium"),
    ("What is the largest desert in the world?", "Antarctic Desert", ["Sahara", "Gobi", "Arabian Desert"], "Geography", "medium"),
    ("How many countries are in Africa?", "54", ["48", "52", "58"], "Geography", "medium"),
    ("What ocean lies between Africa and Australia?", "Indian Ocean", ["Atlantic Ocean", "Pacific Ocean", "Southern Ocean"], "Geography", "medium"),
    # ── Geography — hard ─────────────────────────────────────────────────────
    ("Which country has the most time zones?", "France", ["Russia", "USA", "China"], "Geography", "hard"),
    ("What is the deepest lake in the world?", "Lake Baikal", ["Lake Superior", "Caspian Sea", "Lake Tanganyika"], "Geography", "hard"),
    # ── Entertainment — easy ─────────────────────────────────────────────────
    ("Who played Iron Man in the Marvel Cinematic Universe?", "Robert Downey Jr.", ["Chris Evans", "Chris Hemsworth", "Mark Ruffalo"], "Entertainment", "easy"),
    ("What animated film features the song 'Let It Go'?", "Frozen", ["Brave", "Tangled", "Moana"], "Entertainment", "easy"),
    ("Who wrote the Harry Potter series?", "J.K. Rowling", ["J.R.R. Tolkien", "C.S. Lewis", "Roald Dahl"], "Entertainment", "easy"),
    ("Which band performed 'Bohemian Rhapsody'?", "Queen", ["The Beatles", "Led Zeppelin", "Pink Floyd"], "Entertainment", "easy"),
    # ── Entertainment — medium ────────────────────────────────────────────────
    ("What TV series features dragons and the Iron Throne?", "Game of Thrones", ["The Witcher", "Vikings", "Merlin"], "Entertainment", "medium"),
    ("Who sang 'Thriller'?", "Michael Jackson", ["Elvis Presley", "Prince", "David Bowie"], "Entertainment", "medium"),
    ("What year was the first iPhone released?", "2007", ["2005", "2006", "2008"], "Entertainment", "medium"),
    ("What is the name of the coffee shop in Friends?", "Central Perk", ["The One Cup", "Java Joe's", "Brew Ha-Ha"], "Entertainment", "medium"),
    ("Which film won the 2010 Academy Award for Best Picture?", "The Hurt Locker", ["Avatar", "Inglourious Basterds", "Up in the Air"], "Entertainment", "medium"),
    # ── Entertainment — hard ──────────────────────────────────────────────────
    ("Which film won the first ever Academy Award for Best Picture?", "Wings", ["Sunrise", "The Broadway Melody", "All Quiet on the Western Front"], "Entertainment", "hard"),
    ("How many Oscars did the film Titanic win?", "11", ["7", "9", "14"], "Entertainment", "hard"),
    # ── Sports — easy ────────────────────────────────────────────────────────
    ("How many players are on a standard football (soccer) team?", "11", ["9", "10", "12"], "Sports", "easy"),
    ("In which sport would you perform a slam dunk?", "Basketball", ["Tennis", "Volleyball", "Football"], "Sports", "easy"),
    ("How many holes are on a standard golf course?", "18", ["12", "16", "20"], "Sports", "easy"),
    # ── Sports — medium ───────────────────────────────────────────────────────
    ("What country has won the most FIFA World Cups?", "Brazil", ["Germany", "Italy", "Argentina"], "Sports", "medium"),
    ("What is the maximum score in a single game of bowling?", "300", ["200", "250", "350"], "Sports", "medium"),
    ("In which sport do players use a shuttlecock?", "Badminton", ["Tennis", "Squash", "Table Tennis"], "Sports", "medium"),
    ("How many points is a touchdown worth in American football?", "6", ["4", "5", "7"], "Sports", "medium"),
    ("How many Grand Slam tennis tournaments are held each year?", "4", ["2", "3", "5"], "Sports", "medium"),
    ("Which country hosted the first modern Olympic Games in 1896?", "Greece", ["France", "USA", "United Kingdom"], "Sports", "medium"),
    # ── Sports — hard ────────────────────────────────────────────────────────
    ("What is the diameter of a standard basketball hoop in inches?", "18 inches", ["15 inches", "16 inches", "20 inches"], "Sports", "hard"),
    ("How many minutes are in a standard NBA basketball quarter?", "12", ["10", "15", "8"], "Sports", "hard"),
    # ── Technology — easy ────────────────────────────────────────────────────
    ("What does CPU stand for?", "Central Processing Unit", ["Computer Personal Unit", "Core Processing Unit", "Central Program Unit"], "Technology", "easy"),
    ("What does RAM stand for?", "Random Access Memory", ["Rapid Application Memory", "Read All Memory", "Remote Access Module"], "Technology", "easy"),
    ("How many bits are in a byte?", "8", ["4", "6", "16"], "Technology", "easy"),
    # ── Technology — medium ───────────────────────────────────────────────────
    ("What does HTTP stand for?", "HyperText Transfer Protocol", ["High Transfer Text Protocol", "HyperText Transmission Protocol", "High Tech Transfer Protocol"], "Technology", "medium"),
    ("What company created Android?", "Google", ["Apple", "Samsung", "Microsoft"], "Technology", "medium"),
    ("What does URL stand for?", "Uniform Resource Locator", ["Universal Resource Locator", "Unique Resource Listing", "Universal Reference Link"], "Technology", "medium"),
    ("What programming language is primarily used for web styling?", "CSS", ["JavaScript", "Python", "HTML"], "Technology", "medium"),
    ("What does GPU stand for?", "Graphics Processing Unit", ["General Processing Unit", "Graphical Program Unit", "Global Processing Utility"], "Technology", "medium"),
    # ── Technology — hard ─────────────────────────────────────────────────────
    ("What was the name of the world's first programmable electronic computer?", "ENIAC", ["UNIVAC", "EDVAC", "Colossus"], "Technology", "hard"),
    ("What is the name of the protocol that assigns IP addresses automatically?", "DHCP", ["DNS", "FTP", "SMTP"], "Technology", "hard"),
]


def upgrade() -> None:
    op.create_table(
        "questions",
        sa.Column("id", sa.Uuid(as_uuid=True), primary_key=True),
        sa.Column("question_text", sa.Text, nullable=False),
        sa.Column("correct_answer", sa.String(500), nullable=False),
        sa.Column("wrong_answers", sa.JSON, nullable=False),
        sa.Column("category", sa.String(100), nullable=False, server_default="General Knowledge"),
        sa.Column("difficulty", sa.String(10), nullable=False, server_default="medium"),
        sa.Column("source", sa.String(20), nullable=False, server_default="custom"),
        sa.Column(
            "created_by",
            sa.Uuid(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            nullable=False,
            server_default=sa.text("now()"),
        ),
    )

    conn = op.get_bind()
    for item in _SEED:
        q_text, correct, wrong, category, difficulty = item
        conn.execute(
            sa.text(
                "INSERT INTO questions (id, question_text, correct_answer, wrong_answers, category, difficulty, source) "
                "VALUES (:id, :qt, :ca, CAST(:wa AS jsonb), :cat, :diff, 'seeded')"
            ),
            {
                "id": str(_uuid.uuid4()),
                "qt": q_text,
                "ca": correct,
                "wa": json.dumps(wrong),
                "cat": category,
                "diff": difficulty,
            },
        )


def downgrade() -> None:
    op.drop_table("questions")
