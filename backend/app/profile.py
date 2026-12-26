import json
from functools import lru_cache

from app.config import get_settings
from app.models import CandidateProfile


@lru_cache
def load_profile() -> CandidateProfile:
    """Load and validate the candidate profile once. Edit data/candidate.json to update it."""
    path = get_settings().profile_path
    with path.open(encoding="utf-8") as handle:
        data = json.load(handle)
    return CandidateProfile.model_validate(data)


def profile_as_context(profile: CandidateProfile) -> str:
    """Serialise the profile into the exact text the LLM is allowed to use."""
    return profile.model_dump_json(indent=2, exclude_none=True)
