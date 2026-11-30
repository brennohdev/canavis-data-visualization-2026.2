import logging
import threading
from pathlib import Path

import duckdb

from canavis_api.dominio.erros import ConsultaDemorada, DadosIndisponiveis

VIEWS = {
    "v_fato_uf": "fato_producao_uf.parquet",
    "v_fato_microrregiao": "fato_producao_microrregiao.parquet",
    "v_fato_municipio": "fato_producao_municipio.parquet",
    "v_dim_territorio": "dim_territorio.parquet",
    "v_industria": "fato_industria.parquet",
    "v_matriz": "matriz_cobertura.parquet",
    "v_dim_fonte": "dim_fonte.parquet",
}

_log = logging.getLogger(__name__)


def _literal(texto: str) -> str:
    return "'" + texto.replace("'", "''") + "'"


class GoldDuckDB:
    def __init__(self, data_dir: Path, timeout_s: float = 5.0) -> None:
        self._data_dir = data_dir
        self._timeout_s = timeout_s
        self._con: duckdb.DuckDBPyConnection | None = None
        self._trava = threading.Lock()

    def disponivel(self) -> bool:
        return all((self._data_dir / nome).is_file() for nome in VIEWS.values())

    def _conectar(self) -> duckdb.DuckDBPyConnection:
        with self._trava:
            if self._con is not None:
                return self._con
            if not self.disponivel():
                raise DadosIndisponiveis()
            raiz = self._data_dir.resolve()
            con = duckdb.connect(":memory:")
            try:
                for view, arquivo in VIEWS.items():
                    caminho = _literal(str(raiz / arquivo))
                    con.execute(f"CREATE VIEW {view} AS SELECT * FROM read_parquet({caminho})")
                con.execute("SET threads=1")
                con.execute("SET memory_limit='128MB'")
                con.execute(f"SET allowed_directories=[{_literal(str(raiz))}]")
                con.execute("SET enable_external_access=false")
                con.execute("SET lock_configuration=true")
            except duckdb.Error as erro:
                con.close()
                _log.warning("Falha ao abrir os parquet em %s", self._data_dir)
                raise DadosIndisponiveis() from erro
            self._con = con
            return con

    def executar(self, sql: str, params: list | tuple = ()) -> list[tuple]:
        cursor = self._conectar().cursor()
        estourou = threading.Event()

        def interromper() -> None:
            estourou.set()
            cursor.interrupt()

        timer = threading.Timer(self._timeout_s, interromper)
        timer.start()
        try:
            return cursor.execute(sql, list(params)).fetchall()
        except duckdb.Error as erro:
            if estourou.is_set():
                _log.warning("Consulta interrompida após %.1fs", self._timeout_s)
                raise ConsultaDemorada() from erro
            _log.warning("Falha ao consultar os parquet em %s", self._data_dir)
            raise DadosIndisponiveis() from erro
        finally:
            timer.cancel()
            cursor.close()
