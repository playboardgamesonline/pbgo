// MOCK-UP: real games of BoardGameGeek for two searches. The real search asks the server.
const GAMES = [
  {
    "id": 287954,
    "name": "Azul: Summer Pavilion",
    "detail": "2–4 joueurs · 45 min · 2019",
    "picture": "https://cf.geekdo-images.com/843kZ6WR0HfyXWEybA6L7A__small/img/sOiQSPo_DM7G1Om0PF1T2Z8ACcA=/fit-in/200x150/filters:strip_icc()/pic4930887.jpg"
  },
  {
    "id": 256226,
    "name": "Azul: Stained Glass of Sintra",
    "detail": "2–4 joueurs · 45 min · 2018",
    "picture": "https://cf.geekdo-images.com/RrYR1xB8H7D1B5GwNV8jgQ__small/img/vUGmS3mniayuyVOG-1ulrVGnjSg=/fit-in/200x150/filters:strip_icc()/pic4212417.jpg"
  },
  {
    "id": 346965,
    "name": "Azul: Queen's Garden",
    "detail": "2–4 joueurs · 1 h · 2021",
    "picture": "https://cf.geekdo-images.com/l-NBWJ1gIcfOCfrvAw8qvw__small/img/kvxUPoBvCzjV5r6poE29LFUQnSM=/fit-in/200x150/filters:strip_icc()/pic6389125.jpg"
  },
  {
    "id": 316554,
    "name": "Dune: Imperium",
    "detail": "1–4 joueurs · 2 h · 2020",
    "picture": "https://cf.geekdo-images.com/PhjygpWSo-0labGrPBMyyg__small/img/JGgY-nBmkyB8WRp8vcoBLlNMQ5U=/fit-in/200x150/filters:strip_icc()/pic5666597.jpg"
  },
  {
    "id": 397598,
    "name": "Dune: Imperium – Uprising",
    "detail": "1–6 joueurs · 2 h · 2023",
    "picture": "https://cf.geekdo-images.com/UVUkjMV_Q2paVUIUP30Vvw__small/img/H6qmxJrRFjtOAPZOfDoZ480-46I=/fit-in/200x150/filters:strip_icc()/pic7664424.jpg"
  },
  {
    "id": 283355,
    "name": "Dune",
    "detail": "2–6 joueurs · 3 h · 2019",
    "picture": "https://cf.geekdo-images.com/2fgPg6Be--w97zoycObUgg__small/img/OrjzwJVfE8Qnk8e5efbae5EaSeY=/fit-in/200x150/filters:strip_icc()/pic4815198.jpg"
  },
  {
    "id": 367150,
    "name": "Dune: War for Arrakis",
    "detail": "1–4 joueurs · 2 h · 2024",
    "picture": "https://cf.geekdo-images.com/b_Uo-x3szhupSWeQdw5bdg__small/img/890K-CXqdcJoNgICyOlpnru48v4=/fit-in/200x150/filters:strip_icc()/pic7088918.jpg"
  }
]

export const bggGames = (text: string) => {
  const asked = text.toLowerCase()
  return asked.length < 3 ? [] : GAMES.filter(({ name }) => name.toLowerCase().includes(asked)).slice(0, 4)
}
