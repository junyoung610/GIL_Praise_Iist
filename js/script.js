// ===== 설정: 구글 시트 "웹에 게시" CSV 링크를 여기에 붙여넣으세요 =====
// 시트 > 파일 > 공유 > 웹에 게시 > 형식: CSV > 게시 후 생성된 URL을 아래에 입력
// 시트 형식 (1행 헤더, 2행부터 데이터):
//   A열 = 날짜 (YYYY-MM-DD)
//   B열 = 예배 종류 (주일예배 / 금요기도회 등)
//   C열 = 곡 제목
//   D열 = 유튜브 링크
// 같은 곡을 여러 번 했다면 각 날짜마다 한 행씩 입력하면 됩니다.
const SHEET_CSV_URL =
  "https://docs.google.com/spreadsheets/d/e/2PACX-1vRK8wsh8nQLg_Dai0_tmxMCBzgazx62pAd-XGzJdEw2A7NGB_0AYf-LTnQ66TwcIbNtpJtwo6rX8jPy/pub?output=csv";
// ====================================================================

let allSongs = [];
const listEl = document.getElementById("songList");
const countEl = document.getElementById("countLabel");

function parseCSV(text) {
  const rows = [];
  let row = [],
    field = "",
    inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        inQuotes = false;
      } else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ",") {
        row.push(field);
        field = "";
      } else if (c === "\n" || c === "\r") {
        if (c === "\r" && text[i + 1] === "\n") i++;
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      } else field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows.filter((r) => r.length > 1 || r[0] !== "");
}

function formatDate(d) {
  const date = new Date(d);
  if (isNaN(date)) return d;
  return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, "0")}.${String(date.getDate()).padStart(2, "0")}`;
}

function badgeClass(service) {
  if (service === "주일예배") return "sun";
  if (service === "금요기도회") return "fri";
  return "etc";
}

async function loadData() {
  if (SHEET_CSV_URL.includes("여기에")) {
    listEl.innerHTML = '<tr><td colspan="4" class="error">SHEET_CSV_URL을 설정해주세요.</td></tr>';
    return;
  }
  listEl.innerHTML = '<tr><td colspan="4" class="loading">불러오는 중...</td></tr>';
  try {
    const res = await fetch(SHEET_CSV_URL);
    if (!res.ok) throw new Error("네트워크 오류");
    const text = await res.text();
    const rows = parseCSV(text);
    const dataRows = rows.slice(1); // 헤더 제외
    allSongs = dataRows
      .filter((r) => r[2] && r[2].trim())
      .map((r) => ({
        date: (r[0] || "").trim(),
        service: (r[1] || "").trim(),
        title: (r[2] || "").trim(),
        link: (r[3] || "").trim(),
      }));
    applyFilters();
  } catch (err) {
    listEl.innerHTML = `<tr><td colspan="4" class="error">불러오기 실패: ${err.message}</td></tr>`;
  }
}

function applyFilters() {
  const q = document.getElementById("searchBox").value.trim().toLowerCase();
  const service = document.getElementById("serviceFilter").value;
  let filtered = allSongs;
  if (q) filtered = filtered.filter((s) => s.title.toLowerCase().includes(q));
  if (service) filtered = filtered.filter((s) => s.service === service);
  render(filtered);
}

function render(songs) {
  countEl.textContent = `총 ${songs.length}건`;
  if (songs.length === 0) {
    listEl.innerHTML = '<tr><td colspan="4" class="empty">조건에 맞는 찬양이 없습니다.</td></tr>';
    return;
  }
  // 날짜 객체로 변환하여 정확하게 최신순(내림차순) 정렬 적용
  const sorted = [...songs].sort((a, b) => new Date(b.date) - new Date(a.date));

  listEl.innerHTML = sorted
    .map(
      (song) => `<tr>
        <td class="date">${formatDate(song.date)}</td>
        <td><span class="badge ${badgeClass(song.service)}">${song.service || "-"}</span></td>
        <td>${song.title}</td>
        <td>${song.link ? `<a href="${song.link}" target="_blank" rel="noopener">보기</a>` : ""}</td>
      </tr>`,
    )
    .join("");
}

document.getElementById("searchBox").addEventListener("input", applyFilters);
document.getElementById("serviceFilter").addEventListener("change", applyFilters);

loadData();
