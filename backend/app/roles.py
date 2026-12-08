"""Role presets: how much each learning track matters for a target role."""
from __future__ import annotations

ROLES: dict[str, dict] = {
    "ai_engineer": {
        "label": "AI Engineer",
        "tracks": {"genai": 1.0, "sysdesign": 0.8, "python": 0.7, "mlops": 0.7, "ml": 0.6, "behavioral": 0.6,
                   "dl": 0.5, "dsa": 0.5, "data": 0.4},
    },
    "genai_engineer": {
        "label": "GenAI Engineer",
        "tracks": {"genai": 1.0, "sysdesign": 0.8, "python": 0.7, "mlops": 0.6, "behavioral": 0.6, "dl": 0.5,
                   "ml": 0.4, "dsa": 0.4, "data": 0.3},
    },
    "ml_engineer": {
        "label": "ML Engineer",
        "tracks": {"ml": 1.0, "dl": 0.9, "mlops": 0.8, "python": 0.7, "sysdesign": 0.7, "genai": 0.6, "dsa": 0.6,
                   "data": 0.5, "behavioral": 0.5},
    },
    "mlops_engineer": {
        "label": "MLOps / Platform Engineer",
        "tracks": {"mlops": 1.0, "sysdesign": 0.8, "python": 0.7, "genai": 0.5, "ml": 0.5, "data": 0.5,
                   "behavioral": 0.5, "dsa": 0.4, "dl": 0.3},
    },
    "data_scientist": {
        "label": "Data Scientist",
        "tracks": {"ml": 1.0, "data": 0.9, "python": 0.7, "dl": 0.6, "behavioral": 0.6, "genai": 0.5, "dsa": 0.5,
                   "mlops": 0.4, "sysdesign": 0.3},
    },
    "python_backend": {
        "label": "Python Backend Engineer",
        "tracks": {"python": 1.0, "sysdesign": 0.9, "dsa": 0.8, "data": 0.7, "mlops": 0.7, "behavioral": 0.6,
                   "genai": 0.5, "ml": 0.3, "dl": 0.2},
    },
}

CATEGORIES: dict[str, str] = {
    "ai_ml_genai": "AI, ML & GenAI",
    "scenario": "Scenario & System Design",
    "python": "Python & Coding",
    "deployment": "Deployment, Cloud & MLOps",
    "data": "Data, SQL & Other",
}

QTYPES: dict[str, str] = {
    "conceptual": "Conceptual",
    "experience": "Project / experience",
    "scenario": "Scenario",
    "system_design": "System design",
    "coding": "Coding",
    "debugging": "Debugging",
    "behavioral": "Behavioral",
}


def track_weight(role: str, track_id: str) -> float:
    return ROLES.get(role, ROLES["ai_engineer"])["tracks"].get(track_id, 0.3)
