const labels: Record<string, string> = {
  rectangle: "Hình chữ nhật",
  ellipse: "Hình elip",
  triangle: "Hình tam giác",
  pentagon: "Hình ngũ giác",
  hexagon: "Hình lục giác",
  line: "Đoạn thẳng",
  arrow: "Mũi tên",
  draw: "Nét vẽ",
  highlight: "Nét đánh dấu",
  text: "Văn bản",
  image: "Hình ảnh",
  equation: "Công thức",
  "math-figure": "Hình toán học",
  interactive: "Mô phỏng",
  "word-block": "Khối văn bản Word",
  group: "Nhóm đối tượng",
};
export function objectLabel(type: string) {
  return labels[type] ?? "Đối tượng";
}
