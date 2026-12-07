"""Entry point for Hugging Face Spaces and `streamlit run app.py`: runs the playground."""
import runpy
from pathlib import Path

runpy.run_path(str(Path(__file__).resolve().parent / "playground" / "app.py"), run_name="__main__")
