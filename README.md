# FStudio Fit 1.1

PWA de uso pessoal. O programa incluído é demonstrativo, sem prescrição personalizada. Não há vídeos inclusos, contas, sincronização ou avaliação física.

## Executar e instalar

Na pasta do projeto, execute `python3 -m http.server 8000 --bind 127.0.0.1` e abra http://localhost:8000/ no computador. Aguarde “Offline disponível”. Abrir o HTML diretamente não ativa o Service Worker.

No celular use HTTPS. Após validação, os arquivos podem ser publicados na raiz de um repositório GitHub Pages com a branch main e a pasta / (root). O endereço HTTP da rede local não substitui HTTPS. Use Safari → Compartilhar → Adicionar à Tela de Início no iPhone ou Instalar aplicativo no menu do Chrome/Edge em Android e desktop. Para atualizar o aplicativo, incremente a versão em sw.js e feche as janelas antigas após baixar a atualização.

## Dados e ciclos

O primeiro acesso inicia o dia 1. O painel mostra a semana de segunda a domingo. Selecione hoje para registrar séries. Cada confirmação salva repetições e dificuldade. A última série conclui o treino. Nos dias 28 e 56 aparecem lembretes internos. Abra o arquivo .ics de Ajustes em um calendário compatível para adicionar os dois eventos de dia inteiro. Reinicie o ciclo manualmente após a revisão.

Toque na data para abrir o mês. Em Ajustes, defina o início real do ciclo. Se a mudança tornar registros anteriores incompatíveis com a agenda, o aplicativo pede confirmação para abrir outro ciclo sem apagar o histórico. A prática livre não grava séries. A exportação de evolução contém apenas treinos definitivos. As demonstrações ficam separadas no histórico e são incluídas no backup. A versão 1.0 não guardava instruções antigas, portanto a consulta desses registros usa o exercício de mesmo ID quando disponível.

O aviso de descanso usa o áudio e a vibração disponíveis no navegador. Mantenha o app aberto em primeiro plano. O sistema pode suspender a contagem em segundo plano e o Safari no iPhone não oferece a API de vibração.

## Vídeos e atualização

O pacote inclui miniaturas vetoriais e cinco animações 3D originais sem áudio, em arquivos fit-ID.mp4 na raiz. Para outros IDs, siga as instruções abaixo. Para oferecer um vídeo com autorização de distribuição, publique o arquivo em `videos/ID.mp4` (MP4 H.264 recomendado) e inclua o ID no array de `videos.json`. Mantenha as entradas existentes. Não publique gravações pessoais. O catálogo é baixado automaticamente e armazenado em cache conforme o espaço disponível. Arquivos do catálogo podem ser baixados novamente e ficam fora do backup. Vídeos locais antigos têm prioridade e continuam no IndexedDB e no backup.

Para atualizar a versão 1.0, substitua os arquivos na mesma origem e caminho, abra online e reabra o aplicativo após a atualização do Service Worker. Confira a versão em Ajustes. Não limpe o armazenamento.

Os dados ficam no IndexedDB do navegador ou app instalado. Use uma instância por vez. Limpar dados, trocar de origem ou perder o dispositivo pode apagar o acesso. Exporte backups regularmente. O JSON de evolução contém as sessões parciais e completas com suas séries. Apenas o backup completo permite restaurar e substitui os dados atuais após confirmação. Ele inclui os MP4 em base64, exige memória proporcional ao tamanho dos arquivos e não é criptografado. Mantenha arquivos pessoais fora do repositório.

## Programa JSON

Copie [programa.json](programa.json), edite em UTF-8 e use Ajustes → Importar programa JSON. A importação inicia um novo ciclo hoje, preservando registros anteriores. Alterar o arquivo distribuído afeta apenas instalações novas.

- `name` é o nome do programa e `demo` é um booleano que identifica demonstrações.
- `exercises` é uma lista de objetos com textos obrigatórios não vazios. Use `id` único com 1 a 64 letras ASCII, dígitos, hífen ou sublinhado. Mantenha o ID apenas para o mesmo movimento. Inclua `name` (nome), `muscles` (músculos), `instructions` (execução) e `care` (cuidados).
- `week` tem exatamente sete posições a partir do início do ciclo, repetidas oito vezes. Use `null` para descanso. Inclua pelo menos um treino com `name` e uma lista não vazia `items` na ordem de execução.
- Cada item referencia um exercício existente. Exemplo válido com duas séries de dez e descanso em segundos

```json
{"id":"squat","sets":2,"reps":10,"rest":45}
```

Os números são inteiros. São aceitos de 1 a 50 séries, 1 a 999 repetições e 0 a 3600 segundos de descanso.
