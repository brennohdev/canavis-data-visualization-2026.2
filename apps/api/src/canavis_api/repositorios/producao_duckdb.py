from pathlib import Path

from canavis_api.dominio.producao import ProducaoUF
from canavis_api.dominio.territorio import Uf
from canavis_api.repositorios.gold_duckdb import GoldDuckDB

ARQUIVOS_OBRIGATORIOS = ("fato_producao_uf.parquet", "dim_territorio.parquet")

_SQL = (
    "SELECT f.territorio_id, d.nome_territorio, f.ano_referencia, "
    "f.produtividade_t_ha, f.quantidade_produzida_t, f.area_colhida_ha "
    "FROM v_fato_uf AS f "
    "JOIN v_dim_territorio AS d ON d.territorio_id = f.territorio_id "
    "WHERE d.nivel_territorial = 'uf' AND d.cod_uf = ? AND f.ano_referencia = ?"
)


class ProducaoDuckDB:
    def __init__(self, data_dir: Path, gold: GoldDuckDB | None = None) -> None:
        self._data_dir = data_dir
        self._gold = gold or GoldDuckDB(data_dir)

    def disponivel(self) -> bool:
        return all((self._data_dir / nome).is_file() for nome in ARQUIVOS_OBRIGATORIOS)

    def buscar_uf(self, uf: Uf, ano: int) -> ProducaoUF | None:
        linhas = self._gold.executar(_SQL, [uf.cod_ibge, ano])
        if not linhas:
            return None
        linha = linhas[0]
        return ProducaoUF(uf.sigla, linha[0], linha[1], int(linha[2]), linha[3], linha[4], linha[5])
