import React, { useState } from 'react';

// Dữ liệu mẫu kiểm thử
const initialBookings = [
  {
    id: "BK-20261028-101",
    ptName: "Nguyễn Chí Nguyên",
    ptAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
    date: "2026-10-28",
    time: "09:00 - 09:30",
    status: "APPROVED", // APPROVED, PENDING, COMPLETED, CANCELLED
    notes: "Tập trung siết cơ bụng và ngực",
    canReschedule: true,
  },
  {
    id: "BK-20261029-089",
    ptName: "Lê Hoàng Yến",
    ptAvatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=300&auto=format&fit=crop&q=80",
    date: "2026-10-29",
    time: "14:00 - 14:30",
    status: "PENDING",
    notes: "Giãn cơ cổ vai gáy",
    canReschedule: true,
  },
  {
    id: "BK-20261020-012",
    ptName: "Nguyễn Chí Nguyên",
    ptAvatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300&auto=format&fit=crop&q=80",
    date: "2026-10-20",
    time: "08:30 - 09:00",
    status: "COMPLETED",
    notes: "Hoàn thành bài Cardio cường độ cao",
    canReschedule: false,
  }
];

export default function My_Booking() {
  const [bookings, setBookings] = useState(initialBookings);
  const [activeTab, setActiveTab] = useState('UPCOMING'); // UPCOMING, COMPLETED, CANCELLED
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [newTime, setNewTime] = useState('');

  // Lọc theo tab
  const filteredBookings = bookings.filter(b => {
    const matchSearch = b.ptName.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchSearch) return false;

    if (activeTab === 'UPCOMING') return b.status === 'APPROVED' || b.status === 'PENDING';
    if (activeTab === 'COMPLETED') return b.status === 'COMPLETED';
    if (activeTab === 'CANCELLED') return b.status === 'CANCELLED';
    return true;
  });

  // Hủy lịch theo quy định hoàn lượt (BR-14: hủy trước giờ tập được hoàn lượt)
  const handleCancelBooking = (id) => {
    if (window.confirm("Bạn có chắc chắn muốn hủy lịch tập này? Buổi tập sẽ được hoàn lại vào gói của bạn.")) {
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'CANCELLED' } : b));
    }
  };

  // Đổi giờ tập
  const handleReschedule = (e) => {
    e.preventDefault();
    if (!newTime) return;
    setBookings(prev => prev.map(b => b.id === selectedBooking.id ? { ...b, time: newTime, status: 'PENDING' } : b));
    setSelectedBooking(null);
    setNewTime('');
    alert("Đã gửi yêu cầu đổi giờ tập sang khung giờ mới!");
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'APPROVED':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Đã duyệt</span>;
      case 'PENDING':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30">Chờ duyệt</span>;
      case 'COMPLETED':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">Đã hoàn thành</span>;
      case 'CANCELLED':
        return <span className="px-3 py-1 text-xs font-semibold rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/30">Đã hủy</span>;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8 font-sans">
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* Tiêu đề & Giới thiệu */}
        <div className="border-b border-slate-800 pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-white">Lịch tập của tôi (My Bookings)</h1>
          <p className="mt-2 text-sm text-slate-400">
            Quản lý lịch hẹn, theo dõi trạng thái phê duyệt của HLV và thực hiện đổi/hủy lịch theo quy định.
          </p>
        </div>

        {/* Thanh tìm kiếm & Tabs trạng thái */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('UPCOMING')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'UPCOMING'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Sắp tới ({bookings.filter(b => b.status === 'APPROVED' || b.status === 'PENDING').length})
            </button>
            <button
              onClick={() => setActiveTab('COMPLETED')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'COMPLETED'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Đã hoàn thành ({bookings.filter(b => b.status === 'COMPLETED').length})
            </button>
            <button
              onClick={() => setActiveTab('CANCELLED')}
              className={`px-4 py-2 text-sm font-medium rounded-lg transition-all ${
                activeTab === 'CANCELLED'
                  ? 'bg-emerald-500 text-slate-950 shadow-md font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              Đã hủy ({bookings.filter(b => b.status === 'CANCELLED').length})
            </button>
          </div>

          <div className="w-full sm:w-72">
            <input
              type="text"
              placeholder="🔍 Lọc theo tên HLV..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
          </div>
        </div>

        {/* Danh sách thẻ lịch tập */}
        {filteredBookings.length === 0 ? (
          <div className="text-center py-16 bg-slate-900/50 rounded-2xl border border-slate-800">
            <p className="text-slate-400 text-base">Không tìm thấy lịch tập nào phù hợp.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredBookings.map((item) => (
              <div 
                key={item.id} 
                className="bg-slate-900/90 border border-slate-800 hover:border-slate-700 rounded-2xl p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition shadow-sm hover:shadow-md"
              >
                {/* Thông tin HLV & Buổi tập */}
                <div className="flex items-center gap-4">
                  <img
                    src={item.ptAvatar}
                    alt={item.ptName}
                    className="w-16 h-16 rounded-xl object-cover border border-slate-700 flex-shrink-0"
                  />
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-mono text-slate-400">{item.id}</span>
                      {getStatusBadge(item.status)}
                    </div>
                    <h3 className="text-lg font-bold text-white">HLV {item.ptName}</h3>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-300">
                      <span>📅 Ngày: <strong>{item.date}</strong></span>
                      <span>⏰ Khung giờ: <strong className="text-emerald-400">{item.time}</strong></span>
                    </div>
                    {item.notes && (
                      <p className="text-xs text-slate-400 italic">Ghi chú: "{item.notes}"</p>
                    )}
                  </div>
                </div>

                {/* Các nút hành động */}
                {activeTab === 'UPCOMING' && (
                  <div className="flex items-center gap-3 w-full md:w-auto justify-end border-t md:border-t-0 pt-4 md:pt-0 border-slate-800">
                    <button
                      onClick={() => setSelectedBooking(item)}
                      className="px-4 py-2 text-sm font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition"
                    >
                      Đổi giờ tập
                    </button>
                    <button
                      onClick={() => handleCancelBooking(item.id)}
                      className="px-4 py-2 text-sm font-medium text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 rounded-xl transition"
                    >
                      Hủy lịch
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Modal đổi giờ tập */}
        {selectedBooking && (
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5">
              <h3 className="text-xl font-bold text-white">Đổi lịch tập với {selectedBooking.ptName}</h3>
              <p className="text-sm text-slate-400">
                Lịch hiện tại: <span className="text-emerald-400 font-semibold">{selectedBooking.date} ({selectedBooking.time})</span>
              </p>

              <form onSubmit={handleReschedule} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2">Chọn khung giờ mới khả dụng</label>
                  <select
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="">-- Chọn khung giờ --</option>
                    <option value="10:00 - 10:30">10:00 - 10:30</option>
                    <option value="15:00 - 15:30">15:00 - 15:30</option>
                    <option value="17:00 - 17:30">17:00 - 17:30</option>
                    <option value="19:00 - 19:30">19:00 - 19:30</option>
                  </select>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedBooking(null)}
                    className="px-4 py-2 text-sm text-slate-400 hover:text-white"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl transition"
                  >
                    Xác nhận đổi
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
