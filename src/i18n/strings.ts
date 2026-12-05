/**
 * UI strings in both languages. Wrestler data carries its own translations;
 * this table covers everything else the interface says.
 *
 * `jp` is typed as `Strings` (derived from `en`), so a missing key is a type
 * error, and `strings.test.ts` checks the two tables stay in step.
 */
import { jpDayName } from '../data/kanji'
import type { CareerStep } from '../data/profiles'
import type { Division, Language, Side } from '../types/banzuke'

const en = {
  appTitle: 'Grand Sumo Banzuke',
  /** Opens with what the word means: most searches for "banzuke" are asking that. */
  standfirst:
    'The banzuke (番付) is the official sumo ranking sheet, published by the Japan Sumo Association before each grand sumo tournament. Here: every rank in all six divisions, in English and Japanese, with each wrestler’s move since the last one.',
  standfirstGuide: 'How to read it',
  /**
   * The home page's title, which is also what search results show: the name people who know the
   * word search for, the phrase people who do not ("sumo rankings"), the date, the Japanese term.
   * At most 60 characters in every month (scripts/lib/home.test.ts).
   */
  homeTitle: (basho: string) => `Grand Sumo Banzuke: Sumo Rankings, ${basho} · 大相撲番付`,
  skipLink: 'Skip to the banzuke',
  scrollToTop: 'Scroll to top',
  languageGroup: 'Language selection',

  // Hero
  announcedOn: (date: string) => `Banzuke announced ${date}`,
  statusLive: (day: number) => `Day ${day}`,
  statusSenshuraku: 'Senshuraku · Day 15',
  statusUpcomingTomorrow: 'Starts tomorrow',
  statusUpcoming: (days: number) => `Starts in ${days} days`,
  statusCompleted: 'Completed',
  /** Between tournaments: what comes next (src/utils/nextBasho.ts builds the parts) */
  nextName: (month: string, nickname: string) => `${month} tournament (${nickname})`,
  nextTournament: (name: string, venue: string, dates: string) =>
    `Next: ${name}, ${venue}, ${dates}.`,
  nextBanzuke: (date: string) => `Banzuke out ${date}.`,
  /** The wait for banzuke day, after nextBanzuke: the one date a fan counts down to off season */
  nextWait: (days: number) =>
    days === 0 ? 'Today.' : days === 1 ? 'Tomorrow.' : `In ${days} days.`,
  dataFrom: 'Banzuke from sumo.or.jp',
  checked: (relative: string) => `checked ${relative}`,
  resultsUpdated: (relative: string) => `results via sumo-api.com, updated ${relative}`,
  resultsFinal: (date: string) => `results via sumo-api.com, final ${date}`,
  sampleData: 'Bundled sample data',
  division: {
    makuuchi: 'Makuuchi',
    juryo: 'Juryo',
    makushita: 'Makushita',
    sandanme: 'Sandanme',
    jonidan: 'Jonidan',
    jonokuchi: 'Jonokuchi',
  } satisfies Record<Division, string>,
  lowerLoading: 'Loading the lower divisions…',
  lowerUnavailable:
    'The divisions below Juryo could not be loaded. Makuuchi and Juryo are still here.',
  divisionGroup: 'Division',

  // Changes since the previous banzuke
  changes: 'Changes',
  changesSince: (basho: string) => `Changes since ${basho}`,
  changesUnavailable: 'The previous banzuke could not be loaded.',
  movementNew: 'New',
  movementToEast: 'W→E',
  movementToWest: 'E→W',
  since: (basho: string) => `since ${basho}`,
  departedHeading: (division: string, basho: string) => `Left ${division} since ${basho}`,
  departedMovedTo: (division: string) => `Now in ${division}`,
  departedGone: 'No longer on the sheet',
  departedOffBanzuke: 'Retired or off the banzuke',
  departedWas: (rank: string) => `was ${rank}`,
  departedNow: (rank: string) => `now ${rank}`,
  departedNone: 'Nobody left.',

  // Tournament results
  results: 'Results',
  resultsThrough: (day: number) => `Results through day ${day}`,
  resultsCardOnly: 'The day 1 card',
  kachikoshi: 'Kachi-koshi',
  makekoshi: 'Make-koshi',
  yusho: 'Yusho',
  record: 'Record',
  boutsNone: 'The card for this day has not been published.',
  previousDay: 'Previous day',
  nextDay: 'Next day',
  raceAfter: (day: number) => `Yusho race after day ${day}`,
  dayName: (day: number, totalDays: number) =>
    day === 1
      ? 'Day 1 · Shonichi'
      : day === totalDays
        ? `Day ${day} · Senshuraku`
        : day === Math.ceil(totalDays / 2)
          ? `Day ${day} · Nakabi`
          : `Day ${day}`,
  todayLabel: 'Today',
  archiveNav: 'Earlier tournaments',
  /** Names the sheet, as archiveViewing does: bare, it read as the name of the ‹ beside it */
  archiveLive: (label: string) => `Current banzuke: ${label}`,
  archiveViewing: (label: string) => `Archived banzuke: ${label}`,
  archiveCurrent: 'Current banzuke',
  archivePrevious: 'Previous tournament',
  archiveNext: 'Next tournament',
  headlineYusho: (name: string, score: string) => `Yusho: ${name} (${score})`,
  /** From the announcement until day 1, beside the 新番付 stamp, which says it in Japanese */
  headlineNew: (date: string) => (date ? `New banzuke, out ${date}` : 'New banzuke'),
  headlineJuryoYusho: (name: string) => `Juryo yusho: ${name}`,
  kadoban: 'Kadoban',
  kadobanLong: 'Kadoban: an eighth loss drops him from Ozeki',
  kadobanNote: 'An eighth loss drops him from Ozeki',
  todayFought: (fought: number, total: number) => `${fought} of ${total} bouts fought`,
  todayNoCard: 'Today’s card is not published yet',
  todayLeads: (names: string, losses: string) => `Leads: ${names}, ${losses}`,
  todayChampion: (name: string) => `Yusho: ${name}`,
  todayUpdated: (relative: string) => `updated ${relative}`,
  todayToCard: 'Today’s card',
  raceLosses: (n: number) => `${n} ${n === 1 ? 'loss' : 'losses'}`,
  raceDecided: 'decided',
  raceCoLeaders: 'the co-leaders meet next',
  undecided: 'Not yet fought',
  boutAgainst: (opponent: string) => `vs ${opponent}`,
  absentDay: 'Absent',
  boutWin: 'Win',
  boutLoss: 'Loss',
  fusenWin: 'Forfeit win',
  fusenLoss: 'Forfeit loss',
  boutDraw: 'Draw',
  boutInjuryDraw: 'Injury draw',
  kinboshi: 'Kinboshi',
  nextBout: (opponent: string, day: number) => `Next: vs ${opponent}, day ${day}`,
  outlookNeeds: (needed: number, remaining: number) =>
    `Needs ${needed} of the last ${remaining} for kachi-koshi`,
  playoff: 'Playoff',
  playoffThreeWay: 'Three-way playoff',
  playoffNote: 'After senshuraku, for the yusho.',
  sansho: {
    shukun: 'Outstanding Performance',
    kanto: 'Fighting Spirit',
    gino: 'Technique',
  },

  // Search
  searchPlaceholder: 'Search wrestlers, stables, regions, or ranks…',
  searchLabel: 'Search wrestlers',
  searchClear: 'Clear search',
  showAll: 'Show all wrestlers',
  showMatchesIn: (count: number, division: string) => `Show ${count} in ${division}`,
  searchCount: (matched: number, total: number) => `${matched} of ${total} wrestlers`,
  noMatches: (query: string) => `Nothing on the sheet for “${query}”.`,
  noMatchesHint:
    'Try a ring name, stable, region, or a rank like “M5” or “ozeki”, in either language.',
  noData: 'No rikishi available right now.',
  noDataHint: 'Check back when the next banzuke is announced.',
  loading: 'Loading the banzuke…',

  // Grid and modal
  side: { east: 'East', west: 'West' } satisfies Record<Side, string>,
  viewDetails: 'View details',
  closeDetails: 'Close wrestler details',
  nameMeaning: 'Ring name',
  rank: 'Rank',
  sideLabel: 'Side',
  stable: 'Stable',
  from: 'From',
  status: 'Status',
  copyLink: 'Copy link',
  linkCopied: 'Link copied',
  officialProfile: 'Official profile',
  previousWrestler: (name: string) => `Previous: ${name}`,
  nextWrestler: (name: string) => `Next: ${name}`,

  // Stable dialog
  openStable: (name: string) => `${name} stable`,
  closeStable: 'Close stable details',
  sekitoriCount: (n: number) => `${n} sekitori`,
  inMakuuchi: (n: number) => `${n} Makuuchi`,
  inJuryo: (n: number) => `${n} Juryo`,
  inLower: (n: number) => `${n} below Juryo`,
  stablemaster: (name: string, rank: string, shikona: string) =>
    `Stablemaster ${name}, former ${rank} ${shikona}`,
  stablemasterUnranked: (name: string) => `Stablemaster ${name}`,
  members: 'On this banzuke',
  noMembers: 'Nobody on this banzuke',
  showOnBanzuke: 'Show on the banzuke',
  profileHeading: 'Profile',
  realName: 'Real name',
  born: 'Born',
  age: (years: number) => `(${years})`,
  height: 'Height',
  weight: 'Weight',
  kimarite: 'Signature moves',
  highestRank: 'Highest rank',
  career: 'Career',
  milestone: {
    debut: 'Debut',
    juryo: 'Juryo',
    makuuchi: 'Makuuchi',
    sanyaku: 'Sanyaku',
    ozeki: 'Ozeki',
    yokozuna: 'Yokozuna',
  } satisfies Record<CareerStep, string>,

  // Data problems
  errorSample: 'Live data unavailable. Showing bundled sample data.',
  errorStale: 'Could not refresh the banzuke. Showing the last saved copy.',
  errorNone: 'Could not load the banzuke. Please check your connection and refresh to try again.',
  errorTitle: 'Something went wrong',
  errorMessage: 'This part of the page could not be displayed.',
  errorDetails: 'Error details',
  errorRetry: 'Try again',
  errorDialog: 'The details could not be loaded. Reload the page to try again.',
  errorReload: 'Reload',

  // Shortcuts
  shortcuts: 'Keyboard shortcuts',
  shortcutSearch: 'Focus the search box',
  shortcutLanguage: 'Switch language',
  shortcutEscape: 'Close the dialog or clear the search',
  shortcutHelp: 'Show or hide this help',
  shortcutArrows: 'Move between wrestlers; ← → in the dialog',
  shortcutsSingleKey: 'Single-key shortcuts (L, /, ?)',
  shortcutsSingleKeyHint: 'Turn off if your speech or assistive software types these keys',

  // Footer
  footerMadeBy: 'Made by',
  footerDataSource: 'Data:',
  footerJsa: 'Japan Sumo Association',
  footerSumoApi: 'results via sumo-api.com',
  footerType: 'Type:',
  footerFontBy: 'by',
  footerCorrections: 'Report a correction',
  footerDisclaimer:
    'This is an unofficial fan project and is not affiliated with the Japan Sumo Association.',
  footerRights: (year: number) => `© ${year} Jon Allen. All Rights Reserved.`,
  guideHeading: 'Reading the banzuke',
  guide: [
    'The banzuke is the sumo ranking sheet: the official rankings for a grand sumo tournament. The Japan Sumo Association publishes it about two weeks before each of the six tournaments a year: Tokyo in January, May and September, Osaka in March, Nagoya in July and Fukuoka in November.',
    'Wrestlers rank from Yokozuna down through Ozeki, Sekiwake, Komusubi and the numbered Maegashira, across six divisions: Makuuchi, Juryo, Makushita, Sandanme, Jonidan and Jonokuchi. At each rank the East side is listed first and stands a half step above the West.',
    'A majority of wins (kachi-koshi) usually means a rise on the next banzuke and a losing record (make-koshi) a fall; ▲ and ▼ show the move since the last tournament. During a tournament ○ is a win and ● a loss, □ and ■ a forfeit win or loss, and 休 a day absent. A record of three numbers counts wins, losses and absences. The best record in each division takes the yusho, the championship.',
  ],
}

export type Strings = typeof en

const jp: Strings = {
  appTitle: '大相撲 番付表',
  standfirst:
    '番付は、日本相撲協会が本場所ごとに発表する力士の順位表です。幕内から序ノ口までの全力士の番付を、英語と日本語で、前場所からの昇降とあわせて見られます。',
  standfirstGuide: '番付の見方',
  homeTitle: (basho: string) => `大相撲 番付表 · ${basho}`,
  skipLink: '番付表へ移動',
  scrollToTop: 'ページの先頭へ',
  languageGroup: '言語の選択',

  announcedOn: (date: string) => `番付発表 ${date}`,
  statusLive: (day: number) => `${day}日目`,
  statusSenshuraku: '千秋楽',
  statusUpcomingTomorrow: '明日初日',
  statusUpcoming: (days: number) => `初日まであと${days}日`,
  statusCompleted: '終了',
  nextName: (month: string, nickname: string) => `${month} (${nickname})`,
  nextTournament: (name: string, venue: string, dates: string) =>
    `次場所：${name}、${venue}、${dates}。`,
  nextBanzuke: (date: string) => `番付発表は${date}。`,
  nextWait: (days: number) =>
    days === 0 ? '本日です。' : days === 1 ? '明日です。' : `あと${days}日です。`,
  dataFrom: '番付：日本相撲協会',
  checked: (relative: string) => `${relative}に更新`,
  resultsUpdated: (relative: string) => `星取：sumo-api.com（${relative}に更新）`,
  resultsFinal: (date: string) => `星取：sumo-api.com（${date}確定）`,
  sampleData: 'サンプルデータを表示中',
  division: {
    makuuchi: '幕内',
    juryo: '十両',
    makushita: '幕下',
    sandanme: '三段目',
    jonidan: '序二段',
    jonokuchi: '序ノ口',
  },
  lowerLoading: '幕下以下を読み込み中…',
  lowerUnavailable: '幕下以下の番付を読み込めませんでした。幕内・十両は表示しています。',
  divisionGroup: '階級',

  changes: '変動',
  changesSince: (basho: string) => `${basho}からの変動`,
  changesUnavailable: '前回の番付を読み込めませんでした。',
  movementNew: '新',
  movementToEast: '西→東',
  movementToWest: '東→西',
  since: (basho: string) => `${basho}から`,
  departedHeading: (division: string, basho: string) => `${basho}から${division}を離れた力士`,
  departedMovedTo: (division: string) => `${division}へ`,
  departedGone: '幕下以下・引退など',
  departedOffBanzuke: '引退など',
  departedWas: (rank: string) => `旧 ${rank}`,
  departedNow: (rank: string) => `現 ${rank}`,
  departedNone: '該当なし',

  results: '星取',
  resultsThrough: (day: number) => `${day}日目までの星取`,
  resultsCardOnly: '初日の取組',
  kachikoshi: '勝ち越し',
  makekoshi: '負け越し',
  yusho: '優勝',
  record: '星取',
  boutsNone: 'この日の取組はまだ発表されていません。',
  previousDay: '前日',
  nextDay: '翌日',
  raceAfter: (day: number) => `${day}日目終了時の優勝争い`,
  dayName: (day: number, totalDays: number) => jpDayName(day, totalDays),
  todayLabel: '本日',
  archiveNav: '過去の番付',
  archiveLive: (label: string) => `最新の番付：${label}`,
  archiveViewing: (label: string) => `過去の番付：${label}`,
  archiveCurrent: '最新の番付へ',
  archivePrevious: '前の場所',
  archiveNext: '次の場所',
  headlineYusho: (name: string, score: string) => `優勝 ${name}（${score}）`,
  headlineNew: (date: string) => (date ? `${date}発表` : '発表'),
  headlineJuryoYusho: (name: string) => `十両優勝 ${name}`,
  kadoban: '角番',
  kadobanLong: '角番：負け越せば大関から陥落',
  kadobanNote: '負け越せば大関から陥落',
  todayFought: (fought: number, total: number) => `${total}番中${fought}番終了`,
  todayNoCard: '本日の取組は未発表',
  todayLeads: (names: string, losses: string) => `トップ：${names}（${losses}）`,
  todayChampion: (name: string) => `優勝：${name}`,
  todayUpdated: (relative: string) => `${relative}に更新`,
  todayToCard: '本日の取組へ',
  raceLosses: (n: number) => `${n}敗`,
  raceDecided: '優勝決定',
  raceCoLeaders: '次は相星決戦',
  undecided: '取組前',
  boutAgainst: (opponent: string) => `対 ${opponent}`,
  absentDay: '休場',
  boutWin: '勝ち',
  boutLoss: '負け',
  fusenWin: '不戦勝',
  fusenLoss: '不戦敗',
  boutDraw: '引き分け',
  boutInjuryDraw: '痛み分け',
  kinboshi: '金星',
  nextBout: (opponent: string, day: number) => `次の取組：${day}日目 対 ${opponent}`,
  outlookNeeds: (needed: number, remaining: number) =>
    `勝ち越しまであと${needed}勝（残り${remaining}番）`,
  playoff: '優勝決定戦',
  playoffThreeWay: '優勝決定巴戦',
  playoffNote: '千秋楽の全取組終了後。',
  sansho: {
    shukun: '殊勲賞',
    kanto: '敢闘賞',
    gino: '技能賞',
  },

  searchPlaceholder: '四股名・部屋・出身地・番付で検索…',
  searchLabel: '力士を検索',
  searchClear: '検索をクリア',
  showAll: 'すべての力士を表示',
  showMatchesIn: (count: number, division: string) => `${division}の${count}人を表示`,
  searchCount: (matched: number, total: number) => `${total}人中 ${matched}人`,
  noMatches: (query: string) => `「${query}」に該当する力士はいません。`,
  noMatchesHint: '四股名、部屋、出身地、または「前頭五」「大関」などの番付で検索できます。',
  noData: '現在表示できる力士がいません。',
  noDataHint: '次の番付発表をお待ちください。',
  loading: '番付表を読み込み中…',

  side: { east: '東', west: '西' },
  viewDetails: '詳細を見る',
  closeDetails: '力士の詳細を閉じる',
  nameMeaning: '四股名の字',
  rank: '地位',
  sideLabel: '東西',
  stable: '部屋',
  from: '出身地',
  status: '備考',
  copyLink: 'リンクをコピー',
  linkCopied: 'コピーしました',
  officialProfile: '公式プロフィール',
  previousWrestler: (name: string) => `前へ：${name}`,
  nextWrestler: (name: string) => `次へ：${name}`,

  openStable: (name: string) => `${name}部屋`,
  closeStable: '部屋の詳細を閉じる',
  sekitoriCount: (n: number) => `関取${n}人`,
  inMakuuchi: (n: number) => `幕内${n}人`,
  inJuryo: (n: number) => `十両${n}人`,
  inLower: (n: number) => `幕下以下${n}人`,
  stablemaster: (name: string, rank: string, shikona: string) =>
    `師匠 ${name}（元${rank} ${shikona}）`,
  stablemasterUnranked: (name: string) => `師匠 ${name}`,
  members: 'この番付の力士',
  noMembers: 'この番付に力士はいません',
  showOnBanzuke: '番付で見る',
  profileHeading: '力士名鑑',
  realName: '本名',
  born: '生年月日',
  age: (years: number) => `（${years}歳）`,
  height: '身長',
  weight: '体重',
  kimarite: '得意技',
  highestRank: '最高位',
  career: '昇進の歩み',
  milestone: {
    debut: '初土俵',
    juryo: '新十両',
    makuuchi: '新入幕',
    sanyaku: '新三役',
    ozeki: '大関昇進',
    yokozuna: '横綱昇進',
  },

  errorSample: '最新データを取得できないため、サンプルデータを表示しています。',
  errorStale: '最新データを取得できないため、保存済みの番付を表示しています。',
  errorNone: '番付を読み込めませんでした。接続を確認して再読み込みしてください。',
  errorTitle: '表示できませんでした',
  errorMessage: 'この部分の表示中に予期しないエラーが起きました。',
  errorDetails: 'エラーの詳細',
  errorRetry: 'もう一度試す',
  errorDialog: '詳細を読み込めませんでした。ページを再読み込みしてください。',
  errorReload: '再読み込み',

  shortcuts: 'キーボードショートカット',
  shortcutSearch: '検索欄にフォーカス',
  shortcutLanguage: '言語を切り替え',
  shortcutEscape: 'ダイアログを閉じる / 検索をクリア',
  shortcutHelp: 'このヘルプの表示・非表示',
  shortcutArrows: '力士の間を移動（ダイアログ内は ← →）',
  shortcutsSingleKey: '1キーのショートカット（L、/、?）',
  shortcutsSingleKeyHint: '音声入力や支援技術がこれらのキーを文字として送る場合はオフに',

  footerMadeBy: '制作：',
  footerDataSource: '出典：',
  footerJsa: '日本相撲協会',
  footerSumoApi: '星取は sumo-api.com より',
  footerType: '書体：',
  footerFontBy: '作',
  footerCorrections: '誤りを報告する',
  footerDisclaimer: '本サイトは非公式のファンプロジェクトであり、日本相撲協会とは関係ありません。',
  footerRights: (year: number) => `© ${year} Jon Allen. All Rights Reserved.`,
  guideHeading: '番付の見方',
  guide: [
    '番付は大相撲の本場所の順位表です。日本相撲協会が年六場所それぞれの約二週間前に発表します。一月・五月・九月は東京、三月は大阪、七月は名古屋、十一月は福岡で開かれます。',
    '力士は横綱を頂点に大関・関脇・小結・前頭と続き、幕内・十両・幕下・三段目・序二段・序ノ口の六つの段に分かれます。同じ地位では東が先に書かれ、西より半枚上です。',
    '勝ち越しなら次の番付で上がり、負け越しなら下がるのが基本で、▲▼は前場所からの昇降を表します。場所中は○が勝ち、●が負け（不戦勝・不戦敗は□・■、休場は休）で、各段で最も成績の良い力士が優勝します。',
  ],
}

export const STRINGS: Record<Language, Strings> = { en, jp }

/** Language attribute for markup in the given UI language. */
export function langAttr(language: Language): 'en' | 'ja' {
  return language === 'jp' ? 'ja' : 'en'
}
