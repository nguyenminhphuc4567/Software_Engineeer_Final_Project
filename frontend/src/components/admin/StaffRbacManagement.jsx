import { useState, useEffect } from 'react'
import { PERMISSION_CATALOG } from '../../lib/rbac'

export default function StaffRbacManagement() {
  const [staffList, setStaffList] = useState([])
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedStaff, setSelectedStaff] = useState(null)
  const [editPermissions, setEditPermissions] = useState([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    phone: '',
    password: '',
    title: '',
    permissions: [],
  })

  const fetchStaff = async () => {
    try {
      const res = await fetch('/api/admin/staff', {
        headers: { Authorization: `Bearer ${localStorage.getItem('token')}` },
      })
      if (res.ok) {
        const data = await res.json()
        setStaffList(data)
      }
    } catch (e) {
      console.error('Lỗi khi tải danh sách nhân sự:', e)
    }
  }

  useEffect(() => {
    fetchStaff()
  }, [])

  const handleToggleStatus = async (staff) => {
    const nextStatus = staff.status === 'ACTIVE' ? 'LOCKED' : 'ACTIVE'
    if (
      !window.confirm(
        `Bạn có chắc muốn ${nextStatus === 'LOCKED' ? 'khóa' : 'mở khóa'} tài khoản ${staff.fullName}?`,
      )
    )
      return

    try {
      const res = await fetch(`/api/admin/staff/${staff.id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      })
      if (res.ok) fetchStaff()
    } catch (e) {
      alert('Thao tác thất bại: ' + e.message)
    }
  }

  const handleSavePermissions = async () => {
    if (!selectedStaff) return
    try {
      const res = await fetch(`/api/admin/staff/${selectedStaff.id}/permissions`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ permissions: editPermissions }),
      })
      if (res.ok) {
        setSelectedStaff(null)
        fetchStaff()
      }
    } catch (e) {
      alert('Lưu phân quyền thất bại: ' + e.message)
    }
  }

  const handleCreateStaff = async (e) => {
    e.preventDefault()
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        setShowAddModal(false)
        setFormData({
          fullName: '',
          email: '',
          phone: '',
          password: '',
          title: '',
          permissions: [],
        })
        fetchStaff()
      } else {
        const err = await res.json()
        alert(err.message || 'Tạo nhân viên thất bại')
      }
    } catch (e) {
      alert('Lỗi hệ thống: ' + e.message)
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Quản lý Tài khoản Nhân viên & Phân quyền RBAC
          </h1>
          <p className="text-sm text-gray-500">
            Quản lý định danh nhân sự, trạng thái khóa/mở và ma trận quyền hạn
          </p>
        </div>
        <button
          onClick={() => setShowAddModal(true)}
          className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg font-medium shadow-sm transition"
        >
          + Thêm nhân viên
        </button>
      </div>

      <div className="bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex gap-4">
          <input
            type="text"
            placeholder="Tìm theo tên, email, sđt..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 w-72 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <table className="min-w-full divide-y divide-gray-200 text-sm">
          <thead className="bg-gray-50 text-gray-600 font-semibold">
            <tr>
              <th className="px-6 py-3 text-left">Nhân viên</th>
              <th className="px-6 py-3 text-left">Chức danh</th>
              <th className="px-6 py-3 text-left">Liên hệ</th>
              <th className="px-6 py-3 text-left">Trạng thái</th>
              <th className="px-6 py-3 text-left">Quyền hạn RBAC</th>
              <th className="px-6 py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {staffList
              .filter(
                (s) =>
                  s.fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  s.email.toLowerCase().includes(searchTerm.toLowerCase()),
              )
              .map((staff) => (
                <tr key={staff.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{staff.fullName}</td>
                  <td className="px-6 py-4 text-gray-600">{staff.title}</td>
                  <td className="px-6 py-4 text-gray-500">
                    {staff.email} <br />
                    <span className="text-sm text-gray-400">{staff.phone}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-sm font-semibold ${staff.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}
                    >
                      {staff.status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {staff.permissions && staff.permissions.length > 0 ? (
                        staff.permissions.map((p) => (
                          <span
                            key={p}
                            className="bg-slate-100 text-slate-700 text-sm px-2 py-0.5 rounded border border-slate-200 font-mono"
                          >
                            {p}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-gray-400 italic">Chưa cấp quyền</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right space-x-2">
                    <button
                      onClick={() => {
                        setSelectedStaff(staff)
                        setEditPermissions(staff.permissions || [])
                      }}
                      className="text-sm font-medium text-blue-600 hover:text-blue-800"
                    >
                      Phân quyền
                    </button>
                    <button
                      onClick={() => handleToggleStatus(staff)}
                      className={`text-sm font-medium ${staff.status === 'ACTIVE' ? 'text-red-600 hover:text-red-800' : 'text-emerald-600 hover:text-emerald-800'}`}
                    >
                      {staff.status === 'ACTIVE' ? 'Khóa' : 'Mở khóa'}
                    </button>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCreateStaff}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-staff-title"
            className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 id="add-staff-title" className="text-xl font-bold text-gray-900">
              Thêm tài khoản nhân viên
            </h2>
            {[
              ['fullName', 'Họ và tên', 'text'],
              ['email', 'Email', 'email'],
              ['phone', 'Số điện thoại', 'tel'],
              ['password', 'Mật khẩu tạm thời', 'password'],
              ['title', 'Chức danh', 'text'],
            ].map(([key, label, type]) => (
              <label key={key} className="block space-y-1 text-sm font-medium text-gray-700">
                {label}
                <input
                  required
                  type={type}
                  value={formData[key]}
                  onChange={(event) =>
                    setFormData((current) => ({ ...current, [key]: event.target.value }))
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2"
                />
              </label>
            ))}
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-gray-700">Quyền hạn ban đầu</legend>
              {PERMISSION_CATALOG.map((item) => (
                <label key={item.id} className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={formData.permissions.includes(item.id)}
                    onChange={(event) =>
                      setFormData((current) => ({
                        ...current,
                        permissions: event.target.checked
                          ? [...current.permissions, item.id]
                          : current.permissions.filter((permission) => permission !== item.id),
                      }))
                    }
                  />
                  {item.label}
                </label>
              ))}
            </fieldset>
            <div className="flex justify-end gap-3 border-t pt-4">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg border px-4 py-2"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white"
              >
                Tạo tài khoản
              </button>
            </div>
          </form>
        </div>
      )}

      {selectedStaff && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-gray-900">
              Phân quyền cho {selectedStaff.fullName}
            </h3>
            <p className="text-sm text-gray-500">
              Tích chọn các quyền hạn nhân viên được phép thao tác:
            </p>
            <div className="space-y-2">
              {PERMISSION_CATALOG.map((item) => (
                <label
                  key={item.id}
                  className="flex items-start gap-3 p-2.5 rounded-lg border border-gray-200 hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={editPermissions.includes(item.id)}
                    onChange={(e) => {
                      if (e.target.checked) setEditPermissions([...editPermissions, item.id])
                      else setEditPermissions(editPermissions.filter((id) => id !== item.id))
                    }}
                    className="mt-1 rounded text-emerald-600"
                  />
                  <div>
                    <div className="font-semibold text-sm text-gray-800">
                      {item.label} <code className="text-sm text-gray-500">({item.id})</code>
                    </div>
                    <div className="text-sm text-gray-500">{item.detail}</div>
                  </div>
                </label>
              ))}
            </div>
            <div className="flex justify-end gap-3 pt-4 border-t">
              <button
                onClick={() => setSelectedStaff(null)}
                className="px-4 py-2 border rounded-lg text-sm text-gray-700"
              >
                Hủy
              </button>
              <button
                onClick={handleSavePermissions}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-medium"
              >
                Lưu quyền
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
