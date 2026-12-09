// Chữ hai thứ tiếng cho các khoá credit-model.js trả về (nhóm rủi ro, tuổi nợ, mức màu, dấu hiệu, xu hướng, việc cần làm).
// Dùng chung cho tab Tổng quan của hai vai và thư Outlook. Câu tiếng Việt giữ đúng chữ dashboard cũ.
export const CREDIT_LABELS = {
  vi: {
    buckets: ["Chưa đến hạn", "1–30 ngày", "31–60 ngày", "61–90 ngày", "91–120 ngày", "Trên 120 ngày"],
    tiers: { N0: "Chưa đến hạn", N1: "N1 · Quá hạn bình thường", N2: "N2 · Cần theo dõi", N3: "N3 · Nợ xấu",
      N4: "N4 · Nợ xấu, sự kiện pháp lý", X: "X · Không phải rủi ro tín dụng" },
    levels: ["Trắng", "Vàng", "Cam", "Đỏ", "Tím"],
    signals: ["Nợ tăng mà quá hạn không giảm", "Quá hạn đứng yên so với tuần trước", "Nợ trên 60 ngày tăng",
      "Chưa có giải trình của Sales", "Chưa có điều khoản thanh toán", "Toàn bộ dư nợ đã quá hạn",
      "Lỡ hẹn: đã qua ngày Sales hẹn mà quá hạn không giảm"],
    trend: {
      notDue: "Chưa đến hạn thanh toán.", newCustomer: "Khách mới xuất hiện trong bảng tuần này.",
      newNotReduced: "Khách phát sinh lô mới nhưng nợ cũ không giảm.", stuck: "Quá hạn đứng yên so với tuần trước, chưa thu được đồng nào.",
      brokenPromise: "Đã quá ngày hẹn trả ({date}) mà quá hạn chưa giảm.", collected: "Đã thu bớt {amount} so với tuần trước.",
      aging: "Nợ đang già đi, tiền chuyển sang nhóm tuổi cao hơn.", allOverdue: "Toàn bộ dư nợ đã quá hạn.",
      over120: "Có {amount} nằm ở nhóm trên 120 ngày.", noTerm: "Chưa có điều khoản thanh toán nên chưa xác định chắc chắn được quá hạn.",
      noReason: "Chưa có giải trình từ Sales.",
    },
    actions: {
      N4: "Chuyển hồ sơ thu hồi. Rà soát chứng từ gốc để xét trích dự phòng theo TT48/2019.",
      N3_120: "Dừng cấp dịch vụ mới. Chốt công văn đòi nợ có xác nhận gửi. Kế toán trưởng ký xác nhận phân nhóm.",
      N3: "Dừng cấp dịch vụ mới. Yêu cầu cam kết ngày cụ thể bằng văn bản trong 7 ngày.",
    },
    noSales: "Chưa có Sales", noReason: "Chưa có lý do tuần này", lastWeek: "Tuần trước: {text}",
  },
  en: {
    buckets: ["Not yet due", "1–30 days", "31–60 days", "61–90 days", "91–120 days", "Over 120 days"],
    tiers: { N0: "Not yet due", N1: "N1 · Normal overdue", N2: "N2 · Watch", N3: "N3 · Bad debt",
      N4: "N4 · Bad debt, legal event", X: "X · Not a credit risk" },
    levels: ["White", "Yellow", "Orange", "Red", "Purple"],
    signals: ["Balance up while overdue did not fall", "Overdue unchanged since last week", "Debt over 60 days grew",
      "No explanation from Sales", "No payment term", "The whole balance is overdue",
      "Missed promise: the promised date passed and overdue did not fall"],
    trend: {
      notDue: "Not yet due.", newCustomer: "New in this week's report.",
      newNotReduced: "New shipments while the old debt did not go down.", stuck: "Overdue unchanged since last week; nothing collected.",
      brokenPromise: "The promised date ({date}) passed and overdue did not go down.", collected: "Collected {amount} since last week.",
      aging: "Debt is ageing into older buckets.", allOverdue: "The whole balance is overdue.",
      over120: "{amount} is over 120 days.", noTerm: "No payment term, so overdue cannot be confirmed.",
      noReason: "No explanation from Sales yet.",
    },
    actions: {
      N4: "Hand over to collections. Review the source documents for a provision under Circular 48/2019.",
      N3_120: "Stop new services. Send a formal demand letter with proof of delivery. The chief accountant signs off the grouping.",
      N3: "Stop new services. Ask for a written commitment to a specific date within 7 days.",
    },
    noSales: "No salesman", noReason: "No reason this week", lastWeek: "Last week: {text}",
  },
};

export const dmy = (d) => (d ? `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}` : "");
