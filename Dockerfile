# Container for Hugging Face Spaces (Docker SDK) or any host. Listens on 7860.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 \
    AG_HOSTED=1 AG_PROVIDER=none AG_CONFIDENTIAL=1 \
    STREAMLIT_BROWSER_GATHER_USAGE_STATS=false

# Spaces run containers as uid 1000
RUN useradd -m -u 1000 user
WORKDIR /home/user/app

COPY --chown=user requirements.txt pyproject.toml README.md ./
RUN pip install -r requirements.txt
COPY --chown=user . .
RUN pip install --no-deps .

USER user
ENV HOME=/home/user
EXPOSE 7860
CMD ["streamlit", "run", "app.py", "--server.address=0.0.0.0", "--server.port=7860", "--server.headless=true", \
     "--browser.gatherUsageStats=false", "--server.fileWatcherType=none"]
