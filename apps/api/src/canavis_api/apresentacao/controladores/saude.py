from fastapi.responses import JSONResponse

from canavis_api.aplicacao.saude import ConsultarSaude
from canavis_api.apresentacao.controladores.base import ControladorBase
from canavis_api.apresentacao.esquemas import SaudeResposta


class SaudeControlador(ControladorBase):
    def __init__(self, consultar_saude: ConsultarSaude) -> None:
        self._consultar_saude = consultar_saude
        super().__init__()

    def _registrar_rotas(self) -> None:
        self.router.add_api_route(
            "/saude",
            self.saude,
            methods=["GET"],
            response_model=SaudeResposta,
            responses={503: {"model": SaudeResposta}},
        )

    def saude(self) -> JSONResponse:
        saude = self._consultar_saude.executar()
        if saude.dados:
            corpo = SaudeResposta(
                status="ok",
                dados=True,
                fontes=[
                    {
                        "fonte_id": f.fonte_id,
                        "ultimo_ano": f.ultimo_ano,
                        "defasagem_anos": f.defasagem_anos,
                    }
                    for f in saude.fontes
                ],
            )
            return JSONResponse(corpo.model_dump())
        corpo = SaudeResposta(status="degradado", dados=False)
        return JSONResponse(corpo.model_dump(), status_code=503)
