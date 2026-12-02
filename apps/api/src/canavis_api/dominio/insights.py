from dataclasses import dataclass
from typing import Literal, Protocol


@dataclass(frozen=True)
class Insight:
    regra_id: str
    funcao: str
    texto: str
    severidade: str
    evidencias: dict[str, str | int | float]
    limitacoes: tuple[str, ...]


class EngineInsights(Protocol):
    def avaliar(self, contexto: dict, limite: int | None) -> tuple[Insight, ...]: ...


Referencia = Literal["selecao", "grupo"]
