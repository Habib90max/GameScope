from fastapi import FastAPI
import pandas as pd
from pathlib import Path
import joblib
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from Backend.rag import answer_question

# Create FastAPI application
app = FastAPI(
    title="GameScope API",
    description="Backend API for Video Game Market Intelligence",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "https://gamescope-omega-inky.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Home endpoint
@app.get("/")
def home():
    return {
        "message": "Welcome to GameScope API!",
        "status": "Running"
    }

# Health check endpoint
@app.get("/health")
def health_check():
    return {
        "status": "Healthy"
    }

@app.get("/data/summary")
def data_summary():
    return {
        "total_games": int(len(df)),
        "total_platforms": int(df["Platform"].nunique()),
        "total_genres": int(df["Genre"].nunique()),
        "total_publishers": int(df["Publisher"].nunique()),
        "total_global_sales": round(
            float(df["Global_Sales"].sum()), 2
        ),
        "average_global_sales": round(
            float(df["Global_Sales"].mean()), 2
        )
    }

@app.get("/analytics/sales-by-genre")
def sales_by_genre():

    genre_sales = (
        df.groupby("Genre")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
    )

    return {
        "genres": genre_sales.index.tolist(),
        "sales": genre_sales.round(2).tolist()
    }

# Get the main project directory
BASE_DIR = Path(__file__).resolve().parent.parent

# Load cleaned dataset
DATA_PATH = BASE_DIR / "Dataset" / "cleaned_video_game_sales.csv"

df = pd.read_csv(DATA_PATH)

# Load trained Random Forest model
MODEL_PATH = BASE_DIR / "Models" / "random_forest_model.pkl"

model = joblib.load(MODEL_PATH)

class GameInput(BaseModel):
    Platform: str
    Year_of_Release: float
    Genre: str
    Publisher: str

class AssistantQuestion(BaseModel):
    question: str

def get_dataset_context():

    # Overall dataset information
    summary = {
        "total_games": len(df),
        "total_platforms": df["Platform"].nunique(),
        "total_genres": df["Genre"].nunique(),
        "total_publishers": df["Publisher"].nunique(),
        "total_global_sales": round(df["Global_Sales"].sum(), 2)
    }

    # Sales by genre
    genre_sales = (
        df.groupby("Genre")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
        .round(2)
        .to_dict()
    )

    # Sales by platform
    platform_sales = (
        df.groupby("Platform")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
        .head(15)
        .round(2)
        .to_dict()
    )

    # Sales by publisher
    publisher_sales = (
        df.groupby("Publisher")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
        .head(15)
        .round(2)
        .to_dict()
    )

    # Sales by year
    yearly_sales = (
        df.groupby("Year_of_Release")["Global_Sales"]
        .sum()
        .sort_index()
        .round(2)
        .to_dict()
    )

    # Top 10 games
    top_games = (
        df.nlargest(10, "Global_Sales")
        [["Name", "Platform", "Year_of_Release",
          "Genre", "Global_Sales"]]
        .to_dict(orient="records")
    )

    # Regional sales
    regional_sales = (
        df[["NA_Sales", "EU_Sales", "JP_Sales", "Other_Sales"]]
        .sum()
        .round(2)
        .to_dict()
    )

    return {
        "summary": summary,
        "sales_by_genre": genre_sales,
        "top_15_platforms": platform_sales,
        "top_15_publishers": publisher_sales,
        "sales_by_year": yearly_sales,
        "top_10_games": top_games,
        "regional_sales": regional_sales
    }


@app.post("/predict")
def predict_sales(game: GameInput):

    game_data = pd.DataFrame([game.model_dump()])

    prediction = model.predict(game_data)[0]

    return {
        "predicted_global_sales": round(float(prediction), 2),
        "unit": "million",
        "note": "This is an estimate based on historical data."
    }

@app.get("/analytics/sales-by-platform")
def sales_by_platform():

    platform_sales = (
        df.groupby("Platform")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
    )

    return {
        "platforms": platform_sales.index.tolist(),
        "sales": platform_sales.round(2).tolist()
    }

@app.get("/analytics/top-games")
def top_games():

    top_10 = (
        df.nlargest(10, "Global_Sales")
        [["Name", "Platform", "Year_of_Release",
          "Genre", "Global_Sales"]]
    )

    return {
        "games": top_10.to_dict(orient="records")
    }

@app.get("/data/games")
def get_games(
    search: str = "",
    genre: str = "",
    platform: str = "",
    year: int | None = None ,
    page: int = 1,
    page_size: int = 20,
    sort_by: str = "Global_Sales",
    sort_order: str = "desc"
):
    filtered = df.copy()

    # Search by game title
    if search:
        filtered = filtered[
            filtered["Name"].str.contains(
                search, case=False, na=False
            )
        ]

    # Filter by genre
    if genre:
        filtered = filtered[filtered["Genre"] == genre]

    # Filter by platform
    if platform:
        filtered = filtered[filtered["Platform"] == platform]

    # Filter by release year
    if year is not None:
        filtered = filtered[
            filtered["Year_of_Release"] == year
        ]
    allowed_sort_columns = [
    "Name",
    "Platform",
    "Genre",
    "Year_of_Release",
    "Global_Sales"
]

    if sort_by not in allowed_sort_columns:
        sort_by = "Global_Sales"

    if sort_order.lower() not in ["asc", "desc"]:
        sort_order = "desc"

    filtered = filtered.sort_values(
    by=sort_by,
    ascending=(sort_order.lower() == "asc"),
    na_position="last"
)
    total = len(filtered)

    # Pagination
    page = max(page, 1)
    page_size = max(1, min(page_size, 100))

    start = (page - 1) * page_size
    end = start + page_size

    records = filtered.iloc[start:end].copy()

    # Make missing values JSON-safe
    records = records.astype(object).where(
        pd.notna(records), None
    )

    return {
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": (total + page_size - 1) // page_size,
        "games": records.to_dict(orient="records")
    }


@app.get("/data/filter-options")
def get_filter_options():
    return {
        "genres": sorted(df["Genre"].dropna().unique().tolist()),
        "platforms": sorted(df["Platform"].dropna().unique().tolist()),
        "years": sorted(
            df["Year_of_Release"].dropna().astype(int).unique().tolist(),
            reverse=True
        )
    }


@app.get("/analytics/sales-by-year")
def sales_by_year():
    yearly_sales = (
        df.groupby("Year_of_Release")["Global_Sales"]
        .sum()
        .sort_index()
    )

    return {
        "years": yearly_sales.index.astype(int).tolist(),
        "sales": yearly_sales.round(2).tolist()
    }

@app.get("/analytics/regional-sales")
def regional_sales():
    regions = ["NA_Sales", "EU_Sales", "JP_Sales", "Other_Sales"]

    regional_totals = df[regions].sum()

    return {
        "regions": ["North America", "Europe", "Japan", "Other"],
        "sales": regional_totals.round(2).tolist()
    }

@app.get("/analytics/top-publishers")
def top_publishers():
    publisher_sales = (
        df.groupby("Publisher")["Global_Sales"]
        .sum()
        .sort_values(ascending=False)
        .head(10)
    )

    return {
        "publishers": publisher_sales.index.tolist(),
        "sales": publisher_sales.round(2).tolist()
    }

@app.post("/assistant/ask")
def ask_assistant(request: AssistantQuestion):
    dataset_context = get_dataset_context()
    result = answer_question(request.question, dataset_context)
    return result