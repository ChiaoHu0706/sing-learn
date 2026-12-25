// View：每一頁共用的頁首狀態與頁尾
import { $, esc } from "./ui.js";
import { S, saveLocal } from "../models/store.js";
import { levelsOf } from "../models/catalog.js";
import { cloud } from "../services/cloud.js";

const SYNC = {
  local: "",
  ready: "進度會自動存到你的 Claude 帳號。",
  cloud: "進度已存到你的 Claude 帳號，換裝置也看得到。",
  denied: "你目前的權限不能存到雲端。",
  offline: "暫時連不上雲端。",
  partial: "有一份教材太大，雲端存不下，其他的都存好了。"
};
/** 沒有存到雲端時，老實說明資料在哪裡 */
export function showSync() { $("sync").textContent = SYNC[cloud.state] + (["local", "denied", "offline"].includes(cloud.state) ? (saveLocal() ? "進度只存在這個瀏覽器。" : "這個瀏覽器不讓網站保存資料，關掉或重新整理後，進度和教材會消失。") : ""); }
export function showLang() { for (const l of ["ja", "en"]) $("lang-" + l).setAttribute("aria-pressed", S.lang === l); }
/** section：目前在主選單的哪一項 */
export function showNav(section) {
  for (const a of document.querySelectorAll("#nav a")) a.dataset.s === section ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current");
  menu(false);
}
export function menu(open) { $("menu").setAttribute("aria-expanded", open); $("nav").classList.toggle("open", open); }
export function footer() {
  const col = (title, links) => `<div><h2>${title}</h2>${links.map(([href, text]) => `<a href="#${href}">${esc(text)}</a>`).join("")}</div>`;
  $("links").innerHTML = col("日文課程", [["kana", "五十音"], ...levelsOf("ja").map(l => [l.id, l.name])]) + col("英文課程", levelsOf("en").map(l => [l.id, `${l.name} ${l.range}`])) +
    col("練習", [["daily", "今天的練習"], ["songs", "歌曲"], ["words", "單字"], ["quiz", "測驗"], ["placement", "程度檢測"]]) + col("我的", [["progress", "學習紀錄"], ["make", "製作教材"], ["guide", "使用說明"]]);
}
