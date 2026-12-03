from __future__ import annotations
import numpy as np
import pandas as pd

SEMENTE = 2026
REPLICAS_BOOTSTRAP = 5000
REPLICAS_PERMUTACAO = 10000
NIVEL_IC = 95
PONTOS_DA_FAIXA = 6
N_MINIMO = 8
MES_INICIO_SAFRA = 9
MES_FIM_SAFRA = 3
MESES_DA_SAFRA = 7
MESES_ANTES = 12
JANELAS_DE_PRECO = ("antes", "durante")
BASES = ("niveis", "variacoes")
KG_POR_T = 1000
PASSO_DO_PRECO = {"niveis": 1000.0, "variacoes": 10.0}


def _postos(valores: np.ndarray) -> np.ndarray:
    v = np.atleast_2d(np.asarray(valores, dtype=float))
    menores = (v[:, None, :] < v[:, :, None]).sum(axis=2)
    iguais = (v[:, None, :] == v[:, :, None]).sum(axis=2)
    postos = menores + (iguais + 1) / 2
    return postos if np.ndim(valores) > 1 else postos[0]


def _correlacao_linhas(a: np.ndarray, b: np.ndarray) -> np.ndarray:
    ac = a - a.mean(axis=-1, keepdims=True)
    bc = b - b.mean(axis=-1, keepdims=True)
    denominador = np.sqrt((ac**2).sum(axis=-1) * (bc**2).sum(axis=-1))
    with np.errstate(divide="ignore", invalid="ignore"):
        return (ac * bc).sum(axis=-1) / denominador


def spearman(x: np.ndarray, y: np.ndarray) -> float:
    return float(_correlacao_linhas(_postos(x), _postos(y)))


def inclinacao_ols(x: np.ndarray, y: np.ndarray) -> float:
    centrado = x - x.mean(axis=-1, keepdims=True)
    soma = (centrado**2).sum(axis=-1)
    with np.errstate(divide="ignore", invalid="ignore"):
        resultado = (centrado * (y - y.mean(axis=-1, keepdims=True))).sum(axis=-1) / soma
    return resultado if np.ndim(resultado) else float(resultado)


def intervalo_bootstrap(
    x: np.ndarray, y: np.ndarray, replicas: int = REPLICAS_BOOTSTRAP, semente: int = SEMENTE
) -> dict[str, tuple[float, float]]:
    gerador = np.random.default_rng(semente)
    indices = gerador.integers(0, len(x), size=(replicas, len(x)))
    xs, ys = x[indices], y[indices]
    rhos = _correlacao_linhas(_postos(xs), _postos(ys))
    inclinacoes = inclinacao_ols(xs, ys)
    validos = np.isfinite(rhos) & np.isfinite(inclinacoes)
    cauda = (100 - NIVEL_IC) / 2
    limites = [cauda, 100 - cauda]
    return {
        "rho": tuple(float(v) for v in np.percentile(rhos[validos], limites)),
        "inclinacao": tuple(float(v) for v in np.percentile(inclinacoes[validos], limites)),
    }


def faixa_da_reta(
    x: np.ndarray,
    y: np.ndarray,
    pontos: int = PONTOS_DA_FAIXA,
    replicas: int = REPLICAS_BOOTSTRAP,
    semente: int = SEMENTE,
) -> list[dict[str, float]]:
    gerador = np.random.default_rng(semente)
    indices = gerador.integers(0, len(x), size=(replicas, len(x)))
    xs, ys = x[indices], y[indices]
    inclinacoes = inclinacao_ols(xs, ys)
    interceptos = ys.mean(axis=1) - inclinacoes * xs.mean(axis=1)
    validos = np.isfinite(inclinacoes)
    grade = np.linspace(x.min(), x.max(), pontos)
    ajustados = interceptos[validos, None] + inclinacoes[validos, None] * grade[None, :]
    cauda = (100 - NIVEL_IC) / 2
    inferior, superior = np.percentile(ajustados, [cauda, 100 - cauda], axis=0)
    inclinacao = inclinacao_ols(x, y)
    central = y.mean() + inclinacao * (grade - x.mean())
    return [
        {
            "x": float(g),
            "central": float(c),
            "inferior": float(i),
            "superior": float(u),
        }
        for g, c, i, u in zip(grade, central, inferior, superior)
    ]


def p_permutacao(
    x: np.ndarray, y: np.ndarray, replicas: int = REPLICAS_PERMUTACAO, semente: int = SEMENTE
) -> float:
    gerador = np.random.default_rng(semente)
    rx, ry = _postos(x), _postos(y)
    observado = abs(float(_correlacao_linhas(rx, ry)))
    embaralhados = ry[gerador.permuted(np.tile(np.arange(len(ry)), (replicas, 1)), axis=1)]
    rhos = np.abs(_correlacao_linhas(np.broadcast_to(rx, embaralhados.shape), embaralhados))
    extremos = int((rhos >= observado - 1e-12).sum())
    return (extremos + 1) / (replicas + 1)


def _leitura(rho_ic: tuple[float, float], inclinacao_ic: tuple[float, float]) -> str:
    if rho_ic[0] > 0 and inclinacao_ic[0] > 0:
        return "positiva"
    if rho_ic[1] < 0 and inclinacao_ic[1] < 0:
        return "negativa"
    return "sem_relacao_clara"


def sensibilidade(x, y, replicas: int = REPLICAS_BOOTSTRAP, semente: int = SEMENTE) -> dict:
    x = np.asarray(x, dtype=float)
    y = np.asarray(y, dtype=float)
    n = len(x)
    if n < N_MINIMO or not (np.isfinite(x).all() and np.isfinite(y).all()):
        return {"status": "serie_curta", "n": n}
    rho = spearman(x, y)
    inclinacao = inclinacao_ols(x, y)
    if not (np.isfinite(rho) and np.isfinite(inclinacao)):
        return {"status": "sem_variacao", "n": n}
    ic = intervalo_bootstrap(x, y, replicas, semente)
    return {
        "status": "ok",
        "n": n,
        "rho": rho,
        "rho_ic95": ic["rho"],
        "inclinacao": inclinacao,
        "inclinacao_ic95": ic["inclinacao"],
        "p_permutacao": p_permutacao(x, y, semente=semente),
        "leitura": _leitura(ic["rho"], ic["inclinacao"]),
        "semente": semente,
        "replicas": replicas,
    }


def preco_em_reais_por_tonelada(preco_usd_kg: pd.Series, cambio_brl_usd: pd.Series) -> pd.Series:
    return (preco_usd_kg * KG_POR_T * cambio_brl_usd).dropna()


def _mensal(valores: pd.Series) -> pd.Series:
    indice = pd.to_datetime(valores.index).to_period("M")
    return valores.groupby(indice).mean()


def preco_medio_da_safra(reais_mensal: pd.Series, ano_inicio: int, janela: str) -> float:
    if janela == "antes":
        meses = pd.period_range(
            f"{ano_inicio - 1}-{MES_INICIO_SAFRA:02d}", periods=MESES_ANTES, freq="M"
        )
    else:
        meses = pd.period_range(
            f"{ano_inicio}-{MES_INICIO_SAFRA:02d}", periods=MESES_DA_SAFRA, freq="M"
        )
    visto = reais_mensal.reindex(meses)
    return float(visto.mean()) if visto.notna().all() else float("nan")


def tabela_safras(
    shares: dict[int, float], preco_usd_kg: pd.Series, cambio_brl_usd: pd.Series, janela: str
) -> pd.DataFrame:
    reais = preco_em_reais_por_tonelada(_mensal(preco_usd_kg), _mensal(cambio_brl_usd))
    ultimo_mes = reais.index.max() if len(reais) else None
    linhas = []
    for ano, share in sorted(shares.items()):
        fim = pd.Period(f"{ano + 1}-{MES_FIM_SAFRA:02d}", freq="M")
        if ultimo_mes is None or fim > ultimo_mes:
            continue
        preco = preco_medio_da_safra(reais, ano, janela)
        if np.isfinite(preco) and share is not None and np.isfinite(share):
            linhas.append({"ano": ano, "share": float(share), "preco": preco})
    return pd.DataFrame(linhas, columns=["ano", "share", "preco"])


def variacoes(tabela: pd.DataFrame) -> pd.DataFrame:
    consecutivas = tabela["ano"].diff() == 1
    return pd.DataFrame(
        {
            "ano": tabela["ano"],
            "share": tabela["share"].diff(),
            "preco": 100 * tabela["preco"].pct_change(),
        }
    )[consecutivas].reset_index(drop=True)


def sensibilidade_share_preco(
    shares: dict[int, float],
    preco_usd_kg: pd.Series,
    cambio_brl_usd: pd.Series,
    replicas: int = REPLICAS_BOOTSTRAP,
    semente: int = SEMENTE,
) -> dict:
    resultado: dict = {"leituras": [], "faixa": []}
    for janela in JANELAS_DE_PRECO:
        tabela = tabela_safras(shares, preco_usd_kg, cambio_brl_usd, janela)
        if janela == "antes":
            resultado["safras"] = tabela
            if len(tabela) >= N_MINIMO:
                resultado["faixa"] = faixa_da_reta(
                    tabela["preco"].to_numpy(),
                    tabela["share"].to_numpy(),
                    replicas=replicas,
                    semente=semente,
                )
        for base in BASES:
            dados = tabela if base == "niveis" else variacoes(tabela)
            item = sensibilidade(dados["preco"], dados["share"], replicas, semente)
            if item["status"] == "ok":
                passo = PASSO_DO_PRECO[base]
                item["inclinacao"] *= passo
                item["inclinacao_ic95"] = tuple(v * passo for v in item["inclinacao_ic95"])
                item["passo_do_preco"] = passo
            resultado["leituras"].append({"base": base, "janela_preco": janela, **item})
    _ajustar_holm(resultado["leituras"])
    return resultado


def _ajustar_holm(leituras: list[dict]) -> None:
    validas = sorted(
        (item for item in leituras if item["status"] == "ok"), key=lambda i: i["p_permutacao"]
    )
    maximo = 0.0
    for posicao, item in enumerate(validas):
        maximo = max(maximo, min(1.0, (len(validas) - posicao) * item["p_permutacao"]))
        item["p_ajustado"] = maximo
        if item["leitura"] != "sem_relacao_clara" and maximo >= 0.05:
            item["leitura"] = "sinal_isolado"
