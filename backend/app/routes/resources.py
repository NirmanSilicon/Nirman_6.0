from fastapi import APIRouter

router = APIRouter(prefix="/api/resources", tags=["resources"])
RESOURCES = [
    {"name":"Confidential Documents","type":"Documents","sensitivity":"Critical"},
    {"name":"Financial Database","type":"Database","sensitivity":"Critical"},
    {"name":"Customer Records","type":"Database","sensitivity":"High"},
    {"name":"Internal API","type":"API","sensitivity":"Medium"},
    {"name":"Company Files","type":"Files","sensitivity":"High"},
    {"name":"Public Research","type":"Documents","sensitivity":"Low"},
    {"name":"Research API","type":"API","sensitivity":"Low"},
    {"name":"Support API","type":"API","sensitivity":"Low"},
]


@router.get("")
def get_resources():
    return RESOURCES
