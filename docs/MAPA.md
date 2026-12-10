# Endereço e mapa da reclamação (CEP + OpenStreetMap)

O endereço é preenchido pelo **CEP (ViaCEP)** e o ponto exato é marcado num mapa **OpenStreetMap (Leaflet)**. Tudo é gratuito e **não precisa de chave, cadastro nem cartão**. Funciona assim que o frontend sobe.

## Como funciona para o cidadão
1. Digita o **CEP**. Com 8 dígitos, o sistema busca no ViaCEP e preenche rua, bairro, cidade e UF; o cursor pula para o **número**.
2. Completa número (ou marca "Sem número"), complemento e ponto de referência.
3. Opcional: clica em **Marcar no mapa**. O mapa já abre na rua informada (o Nominatim procura a rua), e ele clica no local exato.

Casos especiais: CEP inexistente mostra "CEP não encontrado" e libera o preenchimento manual. CEP geral de cidade pequena preenche só cidade/UF e pede a rua. Com o ViaCEP fora do ar, aparece um aviso e o endereço pode ser digitado à mão.

## Peças

| Recurso na tela | Tecnologia | Onde está no código |
|---|---|---|
| Preencher o endereço pelo CEP | ViaCEP | `src/api/cep.ts`, `src/components/endereco/` |
| Levar o mapa até a rua informada | Nominatim (busca de endereço do OSM) | `src/api/geocodificacao.ts` |
| Marcar no mapa / mapa no detalhe | Leaflet desenhando os blocos (tiles) do OpenStreetMap | `src/components/mapa/` |
| Link "Ver no Google Maps" | Link comum, sem API | `src/utils/geo.ts` |

## Configuração (opcional)

No arquivo `frontend/.env.local`:
```properties
# Centro inicial do mapa = centro da sua cidade (latitude,longitude) e zoom
VITE_MAPA_CENTRO=-23.550520,-46.633308
VITE_MAPA_ZOOM=13
```
Para descobrir as coordenadas: no Google Maps ou em openstreetmap.org, clique com o botão direito no centro da cidade e copie os números.

Depois de alterar o `.env.local`, reinicie o `npm run dev`.

## Regras de uso dos servidores públicos

Os servidores públicos do OpenStreetMap são mantidos por doações e têm regras de uso justo:
- **Crédito obrigatório:** o "© OpenStreetMap" no canto do mapa não pode ser removido (licença ODbL).
- **Nominatim:** no máximo 1 consulta por segundo. O sistema já respeita isso: espera o endereço parar de mudar (0,9 s) e espaça as consultas em pelo menos 1,1 s.
- **ViaCEP:** gratuito e sem chave, mas é um serviço de terceiros: se ficar fora do ar, o cidadão preenche o endereço manualmente.
- **Uso indicado:** desenvolvimento, estudo e baixo volume.

### Em produção (muitos acessos)
Troque os servidores por um provedor de mapas OSM (há opções pagas e com plano gratuito) ou por servidores próprios, só pelas variáveis, sem mudar código:
```properties
VITE_MAPA_TILES_URL=https://seu-provedor/{z}/{x}/{y}.png
VITE_MAPA_ATRIBUICAO=&copy; OpenStreetMap &copy; Seu Provedor
VITE_NOMINATIM_URL=https://seu-nominatim
VITE_VIACEP_URL=https://viacep.com.br
```

## Problemas comuns

| Sintoma | Causa provável |
|---|---|
| "Algumas partes do mapa não carregaram" | Sem internet ou servidor de mapas fora do ar. O ponto ainda pode ser marcado |
| "CEP não encontrado" | CEP digitado errado ou inexistente. Confira ou preencha manualmente |
| "Não foi possível consultar o CEP agora" | Sem internet ou ViaCEP fora do ar. Preencha manualmente |
| O mapa não vai até a rua | O OpenStreetMap não encontrou a rua (comum em ruas novas). O mapa abre no centro da cidade configurado; navegue até o local |
| O mapa abre no centro padrão de Canoas | `VITE_MAPA_CENTRO` vazio ou com formato errado, e o endereço ainda não foi preenchido |

## Voltar para o Google Maps no futuro
O banco guarda apenas latitude e longitude, então trocar de provedor de mapa não afeta os dados. Basta substituir os componentes de `src/components/mapa/` e `src/api/geocodificacao.ts`. O CEP (ViaCEP) é independente do provedor de mapa.
