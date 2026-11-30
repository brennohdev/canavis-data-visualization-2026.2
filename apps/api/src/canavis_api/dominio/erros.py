class ErroDeDominio(Exception):
    pass


class ProducaoNaoEncontrada(ErroDeDominio):
    def __init__(self, sigla: str, ano: int) -> None:
        super().__init__(sigla, ano)
        self.sigla = sigla
        self.ano = ano


class DadosIndisponiveis(ErroDeDominio):
    pass


class MercadoIndisponivel(ErroDeDominio):
    pass


class ParametroMercadoInvalido(ErroDeDominio):
    def __init__(self, parametro: str, valor: str) -> None:
        super().__init__(parametro, valor)
        self.parametro = parametro
        self.valor = valor


class ConsultaDemorada(ErroDeDominio):
    pass


class TerritorioNaoEncontrado(ErroDeDominio):
    def __init__(self, territorio_id: str) -> None:
        super().__init__(territorio_id)
        self.territorio_id = territorio_id


class ParametroInvalido(ErroDeDominio):
    def __init__(self, parametro: str, motivo: str) -> None:
        super().__init__(parametro, motivo)
        self.parametro = parametro
        self.motivo = motivo
