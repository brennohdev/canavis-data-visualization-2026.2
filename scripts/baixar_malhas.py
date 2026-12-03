import json
from datetime import date
from pathlib import Path

import pandas as pd
import requests

RAIZ = Path(__file__).resolve().parents[1]
DESTINO = RAIZ / "data/geo"
DIM_TERRITORIO = RAIZ / "data/processed/dim_territorio.parquet"
BASE = "https://servicodados.ibge.gov.br/api/v3/malhas"
FORMATO = "application/vnd.geo+json"
ATRIBUICAO = "Fonte: IBGE, Malhas Territoriais. Simplificação do CanaVis."
COD_PB = "25"
COD_UFS_ESPERADAS = 27
COD_MICROS_PB_ESPERADAS = 23

MALHAS = (
    {
        "arquivo": "uf.geojson",
        "url": f"{BASE}/paises/BR",
        "parametros": {"intrarregiao": "UF"},
        "tolerancia": 0.03,
        "area_minima": 0.002,
        "prefixo": "uf",
    },
    {
        "arquivo": "microrregioes_pb.geojson",
        "url": f"{BASE}/estados/{COD_PB}",
        "parametros": {"intrarregiao": "microrregiao"},
        "tolerancia": 0.006,
        "area_minima": 0.0,
        "prefixo": "microrregiao",
    },
)


def distancia_ao_segmento(ponto, inicio, fim) -> float:
    dx, dy = fim[0] - inicio[0], fim[1] - inicio[1]
    comprimento = dx * dx + dy * dy
    if comprimento == 0:
        return ((ponto[0] - inicio[0]) ** 2 + (ponto[1] - inicio[1]) ** 2) ** 0.5
    t = max(
        0.0, min(1.0, ((ponto[0] - inicio[0]) * dx + (ponto[1] - inicio[1]) * dy) / comprimento)
    )
    return ((ponto[0] - (inicio[0] + t * dx)) ** 2 + (ponto[1] - (inicio[1] + t * dy)) ** 2) ** 0.5


def simplificar_linha(pontos: list, tolerancia: float) -> list:
    if len(pontos) < 3:
        return pontos
    manter = [False] * len(pontos)
    manter[0] = manter[-1] = True
    pilha = [(0, len(pontos) - 1)]
    while pilha:
        inicio, fim = pilha.pop()
        maior, indice = 0.0, None
        for i in range(inicio + 1, fim):
            distancia = distancia_ao_segmento(pontos[i], pontos[inicio], pontos[fim])
            if distancia > maior:
                maior, indice = distancia, i
        if indice is not None and maior > tolerancia:
            manter[indice] = True
            pilha.extend([(inicio, indice), (indice, fim)])
    return [ponto for ponto, fica in zip(pontos, manter, strict=True) if fica]


def area_com_sinal(anel: list) -> float:
    soma = 0.0
    for (x1, y1), (x2, y2) in zip(anel, anel[1:], strict=False):
        soma += x1 * y2 - x2 * y1
    return soma / 2


def area_do_anel(anel: list) -> float:
    return abs(area_com_sinal(anel))


def orientar(anel: list, horario: bool) -> list:
    if (area_com_sinal(anel) < 0) == horario:
        return anel
    return anel[::-1]


def simplificar_anel(anel: list, tolerancia: float) -> list | None:
    metade = len(anel) // 2
    primeira = simplificar_linha(anel[: metade + 1], tolerancia)
    segunda = simplificar_linha(anel[metade:], tolerancia)
    fechado = primeira[:-1] + segunda
    fechado = [[round(x, 3), round(y, 3)] for x, y in fechado]
    if fechado[0] != fechado[-1]:
        fechado.append(fechado[0])
    return fechado if len(fechado) >= 4 else None


def simplificar_geometria(geometria: dict, tolerancia: float, area_minima: float) -> dict:
    poligonos = (
        [geometria["coordinates"]] if geometria["type"] == "Polygon" else geometria["coordinates"]
    )
    resultado = []
    for poligono in poligonos:
        exterior = simplificar_anel(poligono[0], tolerancia)
        if exterior is None or area_do_anel(exterior) < area_minima:
            continue
        buracos = [simplificar_anel(anel, tolerancia) for anel in poligono[1:]]
        resultado.append(
            [
                orientar(exterior, horario=True),
                *[orientar(b, horario=False) for b in buracos if b is not None],
            ]
        )
    if not resultado:
        maior = max(poligonos, key=lambda p: area_do_anel(p[0]))
        resultado = [[orientar(simplificar_anel(maior[0], tolerancia) or maior[0], horario=True)]]
    return {"type": "MultiPolygon", "coordinates": resultado}


def baixar(url: str, parametros: dict) -> dict:
    resposta = requests.get(
        url,
        params={**parametros, "formato": FORMATO, "qualidade": "intermediaria"},
        timeout=60,
    )
    resposta.raise_for_status()
    return resposta.json()


def codigos_esperados(prefixo: str) -> set[str]:
    dim = pd.read_parquet(DIM_TERRITORIO)
    if prefixo == "uf":
        return set(dim.loc[dim["nivel_territorial"] == "uf", "cod_uf"].astype(str))
    micro = dim[(dim["nivel_territorial"] == "microrregiao") & (dim["cod_uf"] == COD_PB)]
    return set(micro["cod_microrregiao"].astype(str))


def montar(malha: dict) -> dict:
    bruto = baixar(malha["url"], malha["parametros"])
    esperados = codigos_esperados(malha["prefixo"])
    obtidos = {feature["properties"]["codarea"] for feature in bruto["features"]}
    if obtidos != esperados:
        raise SystemExit(
            f"{malha['arquivo']}: códigos da malha não casam com dim_territorio. "
            f"Só na malha: {sorted(obtidos - esperados)}. Só na dim: {sorted(esperados - obtidos)}. "
            "Se as microrregiões saíram da API (risco R10), use as regiões imediatas "
            "(ver docs/entrega-etapa3/fontes-e-licencas.md)."
        )
    features = [
        {
            "type": "Feature",
            "properties": {
                "territorio_id": f"{malha['prefixo']}:{feature['properties']['codarea']}"
            },
            "geometry": simplificar_geometria(
                feature["geometry"], malha["tolerancia"], malha["area_minima"]
            ),
        }
        for feature in sorted(bruto["features"], key=lambda f: f["properties"]["codarea"])
    ]
    return {
        "type": "FeatureCollection",
        "atribuicao": ATRIBUICAO,
        "baixado_em": date.today().isoformat(),
        "features": features,
    }


def main() -> None:
    DESTINO.mkdir(parents=True, exist_ok=True)
    for malha in MALHAS:
        colecao = montar(malha)
        arquivo = DESTINO / malha["arquivo"]
        arquivo.write_text(
            json.dumps(colecao, ensure_ascii=False, separators=(",", ":")) + "\n",
            encoding="utf-8",
        )
        print(
            f"{len(colecao['features'])} áreas, {arquivo.stat().st_size / 1024:.1f} KiB em {arquivo}"
        )


if __name__ == "__main__":
    main()
