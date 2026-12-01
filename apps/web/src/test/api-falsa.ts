const UF = {
  sigla: "PB",
  territorio_id: "uf:25",
  nome: "Paraíba",
  ano: 2023,
  produtividade_t_ha: 55.653875,
  quantidade_produzida_t: 5630113,
  area_colhida_ha: 101163,
};

const PANORAMA = {
  territorio: "uf:25",
  ano: 2023,
  situacao: "presente",
  quantidade_produzida_t: 5630113,
  area_colhida_ha: 101163,
  industria: null,
  indicadores: [
    { id: "produtividade_ponderada", nome: "", unidade: "t/ha", sentido: "maior_melhor", valor: 64.7 },
    { id: "desvio_vs_selecao", nome: "", unidade: "%", sentido: "maior_melhor", valor: -16.96 },
    { id: "desvio_vs_grupo", nome: "", unidade: "%", sentido: "maior_melhor", valor: 3.41 },
    { id: "participacao_regional", nome: "", unidade: "%", sentido: "neutro", valor: 0.9 },
  ],
};

function municipio(indice: number, area: number) {
  return {
    territorio_id: `municipio:25${String(indice).padStart(5, "0")}`,
    nome: `Município ${indice}`,
    quantidade_produzida_t: area * 50,
    area_colhida_ha: area,
    produtividade_t_ha: 50,
    participacao_area_pb: area / 1000,
    situacao: "presente",
  };
}

export const MUNICIPIOS = {
  ano: 2023,
  cobertura: { presente: 25, sem_producao: 0, suprimido: 0, sem_registro: 0 },
  itens: Array.from({ length: 25 }, (_, i) => municipio(i + 1, (25 - i) * 100)),
};

export async function respostaDeApi(url: string | URL | Request): Promise<Response> {
  const endereco = String(url);
  let corpo: unknown = UF;
  if (endereco.includes("/indicadores/panorama")) corpo = PANORAMA;
  if (endereco.includes("/api/v1/municipios")) corpo = MUNICIPIOS;
  return new Response(JSON.stringify(corpo), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
