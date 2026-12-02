// デモモードの初期データ（架空のサンプル）
import type { Customer, Knowledge, Project, ProjectStatus, SalesTarget } from "@/lib/types";

export function createSeedData() {
  const ts = "2026-04-01T09:00:00.000Z";

  const customers: Customer[] = [
    ["c1", "株式会社サンプル商事", "商社", "山田 太郎", "03-0000-0001", "yamada@example.com", "105-0001", "東京都港区虎ノ門"],
    ["c2", "テスト工業株式会社", "製造業", "佐藤 花子", "06-0000-0002", "sato@example.com", "530-0001", "大阪府大阪市北区梅田"],
    ["c3", "みどり不動産株式会社", "不動産", "鈴木 一郎", "052-000-0003", "suzuki@example.com", "460-0008", "愛知県名古屋市中区栄"],
    ["c4", "ひかりクリニック", "医療", "高橋 美咲", "092-000-0004", "takahashi@example.com", "810-0001", "福岡県福岡市中央区天神"],
    ["c5", "株式会社クラウドテック", "IT", "田中 健", "03-0000-0005", "tanaka@example.com", "150-0002", "東京都渋谷区渋谷"],
    ["c6", "さくら物流株式会社", "物流", "渡辺 さくら", "045-000-0006", "watanabe@example.com", "220-0012", "神奈川県横浜市西区みなとみらい"],
  ].map(([id, name, industry, contactPerson, phone, email, postalCode, address]) => ({
    id, name, industry, contactPerson, phone, email, postalCode, address,
    note: "", createdAt: ts, updatedAt: ts,
  }));

  const p = (
    id: string, name: string, customerId: string | null, status: ProjectStatus, owner: string,
    startDate: string, dueDate: string, sales: number | null, expectedSales: number,
    description: string,
  ): Project => ({
    id, name, customerId, status, owner, startDate, dueDate, sales, expectedSales,
    description, createdAt: ts, updatedAt: ts,
  });

  const projects: Project[] = [
    p("p1", "基幹システム刷新", "c1", "done", "青山", "2026-04-01", "2026-06-30", 4800000, 4800000, "販売管理システムの刷新。"),
    p("p2", "営業支援ツール導入", "c1", "in_progress", "青山", "2026-09-01", "2027-01-31", null, 3200000, "SFAの導入と定着支援。"),
    p("p3", "生産管理ダッシュボード構築", "c2", "done", "伊藤", "2026-05-10", "2026-08-31", 2600000, 2600000, "工場の稼働状況を可視化。"),
    p("p4", "在庫最適化コンサルティング", "c2", "in_progress", "伊藤", "2026-10-01", "2026-12-25", null, 1800000, ""),
    p("p5", "物件管理アプリ開発", "c3", "done", "中村", "2026-07-01", "2026-10-31", 3500000, 3500000, "物件・入居者情報の一元管理。"),
    p("p6", "Webサイトリニューアル", "c3", "not_started", "中村", "2027-01-10", "2027-03-31", null, 1500000, ""),
    p("p7", "予約システム導入", "c4", "done", "小林", "2026-08-01", "2026-11-15", 1200000, 1200000, "オンライン予約の受付。"),
    p("p8", "電子カルテ連携", "c4", "not_started", "小林", "2027-02-01", "2027-03-20", null, 2200000, ""),
    p("p9", "社内研修プログラム作成", null, "in_progress", "青山", "2026-11-01", "2026-12-20", null, 600000, "顧客未設定の社内案件。"),
    p("p10", "クラウド移行支援", "c5", "done", "伊藤", "2025-05-01", "2025-07-31", 2900000, 3000000, "オンプレミスのサーバーをクラウドへ移行。"),
    p("p11", "勤怠管理システム導入", "c6", "done", "小林", "2025-08-01", "2025-10-31", 1600000, 1600000, "紙の出勤簿をシステム化。"),
    p("p12", "ECサイト構築", "c1", "done", "青山", "2025-10-01", "2026-01-31", 5200000, 5000000, "自社商品のオンライン販売サイト。"),
    p("p13", "データ分析基盤構築", "c2", "done", "伊藤", "2025-12-01", "2026-03-15", 3800000, 3800000, "生産データの集計・分析基盤。"),
    p("p14", "セキュリティ診断", "c5", "done", "中村", "2026-04-15", "2026-05-31", 900000, 900000, "Webアプリの脆弱性診断。"),
    p("p15", "業務マニュアル電子化", "c6", "done", "小林", "2026-06-01", "2026-09-30", 1400000, 1500000, "紙のマニュアルを社内Wikiへ移行。"),
    p("p16", "RPA導入支援", "c5", "in_progress", "伊藤", "2026-10-15", "2027-02-28", null, 2700000, "請求書処理の自動化。"),
    p("p17", "顧客ポータル開発", "c3", "in_progress", "中村", "2026-09-01", "2027-03-15", null, 4200000, "入居者向けの問い合わせポータル。"),
    p("p18", "社内ネットワーク更改", "c6", "in_progress", "小林", "2026-11-01", "2027-01-20", null, 2000000, ""),
    p("p19", "AIチャットボット導入", "c1", "not_started", "青山", "2027-01-15", "2027-04-30", null, 3000000, "問い合わせ一次対応の自動化。"),
    p("p20", "健診データ管理システム", "c4", "not_started", "小林", "2027-04-01", "2027-07-31", null, 3600000, ""),
  ];

  const knowledge: Knowledge[] = [
    {
      id: "k1", title: "見積書作成ルール", category: "rule", author: "管理部", sourceUrl: "",
      body: "1. 見積書は必ず税抜金額で作成する。\n2. 有効期限は発行日から30日とする。\n3. 100万円以上の見積は部長の承認を得てから提出する。",
      createdAt: ts, updatedAt: ts,
    },
    {
      id: "k2", title: "経費精算の締め日", category: "rule", author: "管理部", sourceUrl: "",
      body: "経費精算は毎月25日締め、翌月10日支払い。領収書の原本は精算申請と同時に提出すること。",
      createdAt: ts, updatedAt: ts,
    },
    {
      id: "k3", title: "初回ヒアリングで確認すること", category: "knowledge", author: "青山", sourceUrl: "",
      body: "・現状の業務フローと課題\n・予算感と決裁者\n・導入希望時期\n・既存システムとの連携の有無\n\nヒアリング内容は案件詳細の概要欄に記録しておくと引き継ぎが楽になる。",
      createdAt: ts, updatedAt: ts,
    },
    {
      id: "k4", title: "中小企業向けIT導入補助金の概要", category: "external", author: "伊藤",
      sourceUrl: "https://example.com/it-subsidy",
      body: "ITツール導入費用の一部を補助する制度。顧客提案時に活用できるか確認する。申請期間と対象ツールは年度ごとに変わるため、最新情報は参照元を確認すること。",
      createdAt: ts, updatedAt: ts,
    },
  ];

  const targets: SalesTarget[] = [
    { id: "t1", periodType: "year", period: "2026", amount: 20000000 },
    { id: "t2", periodType: "quarter", period: "2026-Q3", amount: 5000000 },
    { id: "t3", periodType: "year", period: "2025", amount: 15000000 },
  ];

  return { projects, customers, knowledge, targets };
}
