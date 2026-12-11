const flavors = [
  {
    name: "Лимон и базилик",
    description: document.querySelector("#description").textContent,
    ingredients: "Газированная вода, лимонный сок, сахар, экстракт базилика",
    color: "#ffdc36",
    edge: "#e59a05",
    light: "#fff3ae",
    can: "#ffe459",
    taste: [3, 1, 1],
    note: [3, 0, 1],
  },
  {
    name: "Апельсин и малина",
    description:
      "Спелый апельсин и мягкая сладость малины. В конце — тонкая нота свежей мяты.",
    ingredients:
      "Газированная вода, апельсиновый сок, малиновое пюре, сахар, экстракт мяты",
    color: "#ffa548",
    edge: "#e05818",
    light: "#ffdbb0",
    can: "#ffaf86",
    taste: [1, 3, 0],
    note: [0, 3, 0],
  },
  {
    name: "Лайм и розмарин",
    description:
      "Бодрая кислинка лайма и лёгкая горчинка цедры. Розмарин оставляет прохладное хвойное послевкусие.",
    ingredients:
      "Газированная вода, сок лайма, сахар, цедра лайма, экстракт розмарина",
    color: "#bdd948",
    edge: "#7ea315",
    light: "#eaf4ac",
    can: "#c9e881",
    taste: [2, 0, 3],
    note: [1, 0, 3],
  },
];
const $ = (selector) => document.querySelector(selector);
const viewer = createViewer($("canvas"));
let current = 0;
const buttons = flavors.map((f, i) => {
  const button = document.createElement("button");
  button.className = "choice";
  const img = new Image();
  img.alt = "";
  img.src = viewer.icon(f);
  button.append(img, f.name);
  button.onclick = () => select(i);
  $("#choices").append(button);
  return button;
});
function select(index) {
  current = (index + flavors.length) % flavors.length;
  const f = flavors[current];
  const [fruit, herb] = f.name.split(" и ");
  $("h1").replaceChildren(fruit, document.createElement("br"), " и " + herb);
  $("#description").textContent = f.description;
  $("#name").textContent = f.name;
  $("#ingredients").textContent = f.ingredients + ".";
  $("#notes").textContent = f.description;
  document.documentElement.style.setProperty("--accent", f.light);
  buttons.forEach((b, i) => b.setAttribute("aria-pressed", i === current));
  viewer.prepare(f);
}
$("#prev").onclick = () => select(current - 1);
$("#next").onclick = () => select(current + 1);
function show(caption) {
  $("#caption").textContent = caption;
  $("dialog").showModal();
}
$("#details").onclick = () => show("Лимонад · 330 мл");
$("#close").onclick = () => $("dialog").close();
$("form").onsubmit = (e) => {
  e.preventDefault();
  const { taste, note } = Object.fromEntries(new FormData(e.target));
  const scores = flavors.map((f) => f.taste[taste] * 4 + f.note[note] * 3);
  select(scores.indexOf(Math.max(...scores)));
  $("h1").focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "instant" });
  show("Ваш вкус");
};
select(0);
