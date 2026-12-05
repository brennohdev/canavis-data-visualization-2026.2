import json
import re
import subprocess
import tomllib
from pathlib import Path

import pytest

RAIZ = Path(__file__).resolve().parents[1]
CAMINHO_LOCAL = re.compile(r"/Users/|/home/[a-z]|C:\\Users|C:/Users|file:///")
EXATA = re.compile(r"^==\d+(\.\d+)*$")
VERSAO_EXATA = re.compile(r"^\d+\.\d+\.\d+$")
EXTENSOES_DE_TEXTO = {".py", ".md", ".yml", ".yaml", ".json", ".toml", ".ts", ".tsx", ".css", ".html", ".tex", ".tmdl", ".txt", ".ipynb"}
SO_NEGATIVOS = {"tests/test_gerar_modelo_powerbi.py", "tests/test_higiene_repositorio.py"}


def _versionados() -> list[str]:
    try:
        saida = subprocess.run(
            ["git", "ls-files"], cwd=RAIZ, capture_output=True, text=True, check=True
        ).stdout
    except (OSError, subprocess.CalledProcessError):
        pytest.skip("fora de um repositório git")
    return [linha for linha in saida.splitlines() if linha]


def test_nenhum_arquivo_versionado_tem_caminho_absoluto_de_maquina():
    achados = []
    for nome in _versionados():
        caminho = RAIZ / nome
        if nome in SO_NEGATIVOS or caminho.suffix not in EXTENSOES_DE_TEXTO or not caminho.is_file():
            continue
        for numero, linha in enumerate(caminho.read_text(encoding="utf-8", errors="ignore").splitlines(), 1):
            if CAMINHO_LOCAL.search(linha):
                achados.append(f"{nome}:{numero}")
    assert achados == []


def test_arquivo_de_ambiente_real_nao_e_versionado():
    nomes = _versionados()
    assert ".env" not in nomes
    assert ".env.example" in nomes


def test_env_example_lista_toda_variavel_que_o_codigo_le():
    codigo = (RAIZ / "apps/api/src/canavis_api/settings.py").read_text(encoding="utf-8")
    lidas = set(re.findall(r'"(CANAVIS_[A-Z_]+)"', codigo))
    exemplo = (RAIZ / ".env.example").read_text(encoding="utf-8")
    documentadas = set(re.findall(r"^#? ?(CANAVIS_[A-Z_]+)=", exemplo, flags=re.MULTILINE))
    assert lidas
    assert lidas <= documentadas


def test_dependencias_python_estao_fixadas_em_versao_exata():
    projeto = tomllib.loads((RAIZ / "pyproject.toml").read_text(encoding="utf-8"))["project"]
    declaradas = [*projeto["dependencies"], *[d for extra in projeto["optional-dependencies"].values() for d in extra]]
    soltas = []
    for item in declaradas:
        nome = re.split(r"[=<>~!\[]", item, maxsplit=1)[0]
        restante = item[len(nome):]
        restante = re.sub(r"^\[[^\]]*\]", "", restante)
        if not EXATA.match(restante):
            soltas.append(item)
    assert soltas == []


def test_dependencias_do_web_estao_fixadas_sem_intervalo():
    pacote = json.loads((RAIZ / "apps/web/package.json").read_text(encoding="utf-8"))
    soltas = {
        nome: versao
        for grupo in ("dependencies", "devDependencies")
        for nome, versao in pacote[grupo].items()
        if not VERSAO_EXATA.match(versao)
    }
    assert soltas == {}


def test_actions_do_ci_usam_tag_de_versao_exata():
    soltas = []
    for fluxo in sorted((RAIZ / ".github/workflows").glob("*.yml")):
        for numero, linha in enumerate(fluxo.read_text(encoding="utf-8").splitlines(), 1):
            achado = re.search(r"uses:\s*(\S+)@(\S+)", linha)
            if achado and not re.fullmatch(r"v\d+\.\d+\.\d+", achado.group(2)):
                soltas.append(f"{fluxo.name}:{numero} {achado.group(0)}")
    assert soltas == []


def test_imagens_do_dockerfile_usam_tag_exata():
    soltas = []
    for linha in (RAIZ / "Dockerfile").read_text(encoding="utf-8").splitlines():
        achado = re.search(r"(?:^FROM|--from=)\s*(\S+)", linha)
        if achado and ":" in achado.group(1) and not re.search(r":\d+\.\d+\.\d+(-[a-z]+)?$", achado.group(1)):
            soltas.append(achado.group(1))
    assert soltas == []
