from dataclasses import dataclass
from typing import Any


@dataclass(frozen=True)
class AreaMalha:
    territorio_id: str
    geometria: dict[str, Any]


@dataclass(frozen=True)
class Malha:
    atribuicao: str
    areas: tuple[AreaMalha, ...]
