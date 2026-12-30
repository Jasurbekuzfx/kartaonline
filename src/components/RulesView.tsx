import React from 'react';
import { ChevronLeft, BookOpen, Award, Sparkles, AlertTriangle } from 'lucide-react';

import { GAMES, GameId } from '../games/types';

interface RulesViewProps {
  game: GameId;
  onBack: () => void;
}

const OTHER_RULES: Partial<Record<GameId, string[]>> = {
  durak: [
    '36 talik koloda, har kimga 6 tadan. Kolodaning oxirgi kartasi ochiladi — uning masti kozir.',
    'Kartalar tartibi: 6 < 7 < 8 < 9 < 10 < Valet < Dama < Qirol < Tuz. Kozir har qanday oddiy kartani uradi.',
    'Hujumchi karta tashlaydi, himoyachi uni katta karta yoki kozir bilan uradi. Hujumchi stolda bor qiymatdagi kartalarni qo‘shishi mumkin (ko‘pi bilan 6 ta).',
    'Hammasi urilsa — “Bito”: kartalar chiqib ketadi, himoyachi keyingi hujumchi bo‘ladi. Ura olmasa — “Olish”: stoldagi hamma kartani oladi va navbatni o‘tkazib yuboradi.',
    'Har yurishdan keyin qo‘llar 6 tagacha to‘ldiriladi. Koloda tugab, kartasi oxirgi qolgan o‘yinchi — DURAK.',
    '5 marta durak bo‘lgan o‘yinchi o‘yinni yutqazadi.',
  ],
  bura: [
    '36 talik koloda, har kimga 3 tadan. Kolodaning oxirgi kartasi — kozir.',
    'Kartalar tartibi: 6 < 7 < 8 < 9 < Valet < Dama < Qirol < 10 < Tuz. Ochkolar: Tuz 11, 10 — 10, Qirol 4, Dama 3, Valet 2.',
    'Birinchi yuruvchi 1–3 ta bir xil mastli karta tashlaydi. Qolganlar shuncha karta bilan javob beradi.',
    'Hamma kartalarni ura olgan (har bir kartani o‘sha mastning kattasi yoki kozir bilan) o‘yinchi yurishni yutadi va kartalarni oladi. Keyin hamma 3 tagacha to‘ldiradi.',
    'Raund oxirida: 61+ ochko — jarimasiz, 31–60 — 2 jarima, 31 dan kam — 4 jarima, birorta ham yurish yutmagan — 6 jarima.',
    '12 jarimaga yetgan o‘yinchi yutqazadi.',
  ],
  kozel: [
    '4 kishi, 2x2 juftlik: qarama-qarshi o‘tirganlar sherik. 36 talik koloda, har kimga 9 tadan.',
    'Kozir doim Chillik (♣). Valetlar eng katta kozirlar: J♣ > J♠ > J♥ > J♦, keyin Tuz, 10, Qirol, Dama, 9, 8, 7, 6.',
    'Birinchi tashlangan kartaning mastiga yurish shart. Masti bo‘lmasa — istalgan karta.',
    'Eng katta kozir yoki yurilgan mastning eng kattasi yurishni oladi. Jami 120 ochko.',
    '61+ ochko olgan juftlik raundni yutadi. Raqibga “ko‘z” yoziladi: oddiy — 1, 30 dan kam ochko — 2, birorta ham yurish ololmasa — 3. 60:60 bo‘lsa ko‘zlar keyingi raundga o‘tadi.',
    '12 ko‘zga yetgan juftlik — KOZEL.',
  ],
  g108: [
    '36 talik koloda, har kimga 5 tadan. Bitta karta ochib qo‘yiladi.',
    'Ochiq karta bilan masti yoki qiymati bir xil karta tashlanadi. Bir xil qiymatli bir nechta kartani birdan tashlash mumkin. Mos karta bo‘lmasa — kolodadan 1 ta olinadi, mos kelmasa “Pas”.',
    '8 — yana o‘zingiz yurasiz (mos karta bo‘lmasa, topguncha kolodadan olasiz). 6 — keyingi odam 1 ta ko‘taradi va yurmaydi; u ham 6 tashlasa, keyingisi 2 ta ko‘taradi va hokazo. 7 — keyingi odam 2 ta ko‘taradi va yurmaydi; 7 ga 7 tashlansa 4 ta va hokazo. Tuz — keyingi odam yurmaydi. Pika Qiroli — keyingi odam 4 ta ko‘taradi va yurmaydi.',
    'Dama — istalgan kartaga tashlanadi va mastni o‘zingiz tanlaysiz.',
    'Kimdir kartasini tugatsa, raund tugaydi. Qolganlar qo‘lidagi ochkoni yozadi: Tuz 11, 10 — 10, Qirol 4, Dama 3, Valet 2. Raundni Dama bilan tugatgan −20 (Pika Damasi −40) oladi.',
    '108 dan oshgan o‘yinchi chiqadi, roppa-rosa 108 bo‘lsa — 0 ga tushadi. Oxirgi qolgan o‘yinchi g‘olib.',
  ],
};

export const RulesView: React.FC<RulesViewProps> = ({ game, onBack }) => {
  const other = OTHER_RULES[game];
  if (other) {
    return (
      <div className="flex flex-col h-full w-full px-4 pt-3 pb-5 select-none">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
          <button type="button" onClick={onBack} className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-200 hover:bg-slate-800/60 cursor-pointer">
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-extrabold text-white tracking-wide">{GAMES[game].name} qoidalari</h1>
          <div className="w-10" />
        </div>
        <div className="flex-1 overflow-y-auto space-y-2.5 py-3 pr-1 text-[13px] leading-relaxed text-slate-200">
          {other.map((r, i) => (
            <p key={i} className="p-3 rounded-2xl btn-navy-panel">
              <span className="text-amber-300 font-extrabold mr-1.5">{i + 1}.</span>
              {r}
            </p>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="flex flex-col h-full w-full px-4 pt-3 pb-5 select-none">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800/80">
        <button
          type="button"
          onClick={onBack}
          className="w-10 h-10 rounded-xl flex items-center justify-center text-slate-200 hover:bg-slate-800/60 cursor-pointer"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <h1 className="text-lg font-extrabold text-white tracking-wide">
          O‘yin qoidalari
        </h1>
        <div className="w-10" />
      </div>

      {/* Scrollable Rules Content */}
      <div className="flex-1 overflow-y-auto space-y-3.5 py-3 pr-1 text-xs leading-relaxed text-slate-200">
        {/* Umumiy qoidalar */}
        <section className="p-3.5 rounded-2xl btn-navy-panel space-y-1.5">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
            <BookOpen className="w-4 h-4" />
            <h2>Asosiy qoidalar va koloda</h2>
          </div>
          <p>
            • O‘yinda <strong>32 talik koloda</strong> ishlatiladi: har bir mastda <strong>7, 8, 9, 10, Valet, Dama, Qirol va Tuz</strong> bo‘ladi (6 liklar qo‘shilmaydi, jami <strong>120 ochko</strong>).
          </p>
          <p>
            • <strong>2, 3 yoki 4 kishi</strong> o‘ynashi mumkin. 4 kishilik rejimda <strong>juftlik bo‘lib (2x2)</strong> o‘ynash ham mavjud.
          </p>
          <p>
            • Raund boshida har bir o‘yinchiga <strong>4 tadan karta</strong> tarqatiladi (4 kishi o‘ynaganda kolodada <strong>16 ta karta</strong> qoladi). Keyingi ochilgan karta <strong>kozir (kozyr)</strong> mastini belgilaydi.
          </p>
          <p>
            • O‘yinchilar navbat bilan bitta karta yoki bir xil mastdagi bir nechta karta tashlay oladi. Keyingi o‘yinchi tashlangan kartalarni kattaroq karta yoki kozir bilan urishi, yoki mos miqdorda karta tashlashi kerak.
          </p>
          <p>
            • Yurish yutib olingach, kolodada karta bor bo‘lsa, o‘yinchilar qo‘lini navbat tartibida 4 tagacha to‘ldiradi. Koloda tugagach, o‘yinchilar qo‘lidagi kartalarni o‘ynab tugatadi.
          </p>
        </section>

        {/* Karta ochkolari */}
        <section className="p-3.5 rounded-2xl btn-navy-panel space-y-2">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
            <Award className="w-4 h-4" />
            <h2>Karta ochkolari va kuch tartibi</h2>
          </div>
          <p className="text-slate-300">
            Burkozelda <strong>O‘nlik (10)</strong> Qirol, Dama va Valetdan katta hisoblanadi:
          </p>
          <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums">
            <div className="p-2 rounded-xl bg-[#071120] border border-slate-800 text-center">
              <div className="font-extrabold text-white">Tuz (A)</div>
              <div className="text-amber-400 font-bold">11 ochko</div>
            </div>
            <div className="p-2 rounded-xl bg-[#071120] border border-slate-800 text-center">
              <div className="font-extrabold text-white">O‘nlik (10)</div>
              <div className="text-amber-400 font-bold">10 ochko</div>
            </div>
            <div className="p-2 rounded-xl bg-[#071120] border border-slate-800 text-center">
              <div className="font-extrabold text-white">Qirol (K)</div>
              <div className="text-amber-400 font-bold">4 ochko</div>
            </div>
            <div className="p-2 rounded-xl bg-[#071120] border border-slate-800 text-center">
              <div className="font-extrabold text-white">Dama (Q)</div>
              <div className="text-amber-400 font-bold">3 ochko</div>
            </div>
            <div className="p-2 rounded-xl bg-[#071120] border border-slate-800 text-center">
              <div className="font-extrabold text-white">Valet (J)</div>
              <div className="text-amber-400 font-bold">2 ochko</div>
            </div>
            <div className="p-2 rounded-xl bg-[#071120] border border-slate-800 text-center">
              <div className="font-extrabold text-white">9, 8, 7</div>
              <div className="text-slate-400 font-bold">0 ochko</div>
            </div>
          </div>
        </section>

        {/* Maxsus kombinatsiyalar */}
        <section className="p-3.5 rounded-2xl btn-navy-panel space-y-1.5">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
            <Sparkles className="w-4 h-4" />
            <h2>Maxsus kombinatsiyalar</h2>
          </div>
          <p>
            • <strong>“Bura”</strong> — Qo‘lda 4 ta kozir karta yig‘ilishi.
          </p>
          <p>
            • <strong>“Molodka”</strong> — Bir xil mastdagi 4 ta karta yig‘ilishi.
          </p>
          <p>
            • <strong>“Moskva”</strong> — Qo‘lda 3 ta Tuz bo‘lib, ulardan biri kozir Tuz bo‘lishi.
          </p>
          <p>
            • <strong>“To‘rtta oxir”</strong> — Qo‘lda 4 ta 10 yoki 4 ta Tuz yig‘ilishi.
          </p>
        </section>

        {/* Jarima ochkolari */}
        <section className="p-3.5 rounded-2xl btn-navy-panel space-y-1.5">
          <div className="flex items-center gap-2 text-amber-300 font-extrabold text-sm">
            <AlertTriangle className="w-4 h-4" />
            <h2>Raund yakuni va jarima ochkolari</h2>
          </div>
          <p>• <strong>61 yoki undan ko‘p ochko</strong> — 0 jarima ochkosi (G‘olib).</p>
          <p>• <strong>31–60 ochko</strong> — 2 jarima ochkosi.</p>
          <p>• <strong>0–30 ochko</strong> (kamida 1 ta yurish yutgan) — 4 jarima ochkosi.</p>
          <p>• <strong>Birorta ham yurish yutmagan</strong> — 6 jarima ochkosi.</p>
          <p className="text-amber-300 font-semibold pt-1">
            Jami 12 jarima ochkosiga yetgan o‘yinchi mag‘lub bo‘ladi.
          </p>
        </section>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="w-full h-12 rounded-xl btn-gold-glossy font-extrabold text-sm cursor-pointer"
      >
        Tushunarli, orqaga qaytish
      </button>
    </div>
  );
};
