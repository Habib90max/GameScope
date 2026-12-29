from fastapi import FastAPI
import pandas as pd
from pathlib import Path
import joblib
from pydantic import BaseModel

# Create FastAPI application
app = FastAPI(
    title="GameScope API",
    description="Backend API for Video Game Market Intelligence",
    version="1.0.0"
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
MODEL_PATH = BASE_DIR / "models" / "random_forest_model.pkl"

model = joblib.load(MODEL_PATH)

class GameInput(BaseModel):
    Platform: str
    Year_of_Release: float
    Genre: str
    Publisher: str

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