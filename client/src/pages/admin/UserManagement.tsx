import React, { useEffect, useMemo, useState } from "react";
import { useAdminStore } from "@/store/useAdminStore";
import { Download, Search, X } from "lucide-react";
import { exportToCSV } from "@/utils/exportCsv";

// Country names as stored on addresses -> ISO codes used in the export
const COUNTRY_CODES: Record<string, string> = { india: "in" };

const countryCode = (country?: string) => {
  const c = (country || "India").trim();
  return COUNTRY_CODES[c.toLowerCase()] || c.toLowerCase();
};

// Phone with country code, e.g. +91 98765 43210 -> +919876543210
const phoneWithCountry = (mobile?: string) => {
  const digits = String(mobile || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? `+91${digits}` : `+${digits}`;
};

const splitName = (name?: string) => {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return { first: parts[0] || "", last: parts.slice(1).join(" ") };
};

type SortKey = "newest" | "oldest" | "name-asc" | "name-desc" | "orders-desc" | "orders-asc";

const orderCountOf = (u: any) => u.orderCount ?? u.orders?.length ?? 0;

const UserManagement: React.FC = () => {
  const { users, fetchUsers, isLoading } = useAdminStore();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [ordersFilter, setOrdersFilter] = useState<"all" | "with" | "without">("all");
  const [roleFilter, setRoleFilter] = useState<"all" | "user" | "admin">("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");

  const visibleUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    const qDigits = q.replace(/\D/g, "");
    const list = users.filter((u: any) => {
      if (q) {
        const textMatch = [u.name, u.email, u.pincode]
          .some((v) => String(v || "").toLowerCase().includes(q));
        const phoneMatch = qDigits.length > 0 && String(u.mobile || "").includes(qDigits);
        if (!textMatch && !phoneMatch) return false;
      }
      if (statusFilter === "active" && !u.isActive) return false;
      if (statusFilter === "inactive" && u.isActive) return false;
      if (ordersFilter === "with" && orderCountOf(u) === 0) return false;
      if (ordersFilter === "without" && orderCountOf(u) > 0) return false;
      if (roleFilter !== "all" && (u.role || "user") !== roleFilter) return false;
      return true;
    });
    const time = (u: any) => new Date(u.createdAt || 0).getTime();
    const name = (u: any) => (u.name || u.email || "").toLowerCase();
    return [...list].sort((a: any, b: any) => {
      switch (sortBy) {
        case "oldest": return time(a) - time(b);
        case "name-asc": return name(a).localeCompare(name(b));
        case "name-desc": return name(b).localeCompare(name(a));
        case "orders-desc": return orderCountOf(b) - orderCountOf(a);
        case "orders-asc": return orderCountOf(a) - orderCountOf(b);
        default: return time(b) - time(a);
      }
    });
  }, [users, search, statusFilter, ordersFilter, roleFilter, sortBy]);

  const filtersActive =
    search !== "" || statusFilter !== "all" || ordersFilter !== "all" || roleFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setOrdersFilter("all");
    setRoleFilter("all");
  };

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleExportCSV = () => {
    if (visibleUsers.length === 0) return;

    // Format: Email, Phone, First name, Last name, Zip, Country
    const headers = ["Email", "Phone", "First name", "Last name", "Zip", "Country"];

    const rows = visibleUsers.map((u: any) => {
      const { first, last } = splitName(u.name);
      return [
        u.email || "",
        phoneWithCountry(u.mobile),
        first,
        last,
        u.pincode || "",
        countryCode(u.country),
      ];
    });

    const filename = `users_export_${new Date().toISOString().split("T")[0]}.csv`;
    exportToCSV(filename, headers, rows, { bom: false });
  };

  if (isLoading && users.length === 0)
    return <div className="p-8 text-center text-xl">Loading users...</div>;

  return (
    <div className="p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-3">
            User Management
            <span className="bg-yellow-100 text-yellow-800 text-xs font-extrabold px-2.5 py-1 rounded-full border border-yellow-200">
              {filtersActive ? `${visibleUsers.length} of ${users.length}` : users.length} Users
            </span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Manage registered accounts, order histories & export data. Accounts
            without a mobile number and no orders yet are not listed.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          disabled={visibleUsers.length === 0}
          className="bg-[#2C5530] hover:bg-[#1a3a20] text-white px-4 py-2.5 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm hover:shadow-md transition-all disabled:opacity-50"
        >
          <Download size={16} />
          Export CSV
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, mobile or pincode"
            className="w-full pl-9 pr-3 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:border-[#2C5530]"
          />
        </div>
        <select aria-label="Status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-700 bg-white outline-none focus:border-[#2C5530]">
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
        <select aria-label="Orders" value={ordersFilter} onChange={(e) => setOrdersFilter(e.target.value as any)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-700 bg-white outline-none focus:border-[#2C5530]">
          <option value="all">All customers</option>
          <option value="with">With orders</option>
          <option value="without">No orders yet</option>
        </select>
        <select aria-label="Role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value as any)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-700 bg-white outline-none focus:border-[#2C5530]">
          <option value="all">All roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <select aria-label="Sort by" value={sortBy} onChange={(e) => setSortBy(e.target.value as SortKey)} className="border border-gray-200 rounded-xl px-3 py-2.5 text-xs font-bold text-gray-700 bg-white outline-none focus:border-[#2C5530]">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name-asc">Name A–Z</option>
          <option value="name-desc">Name Z–A</option>
          <option value="orders-desc">Most orders</option>
          <option value="orders-asc">Fewest orders</option>
        </select>
        {filtersActive && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1 px-3 py-2.5 text-xs font-bold text-gray-500 hover:text-red-600"
          >
            <X size={14} /> Clear
          </button>
        )}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Name
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Email
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Mobile
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Role
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Orders
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Joined
              </th>
              <th className="px-6 py-3.5 text-left text-xs font-bold text-gray-500 uppercase tracking-wider">
                Status
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {visibleUsers.map((user: any) => (
              <tr key={user._id} className="hover:bg-gray-50/60 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <div className="h-10 w-10 rounded-xl bg-yellow-50 text-yellow-700 font-bold flex items-center justify-center border border-yellow-200/60">
                      {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                    </div>
                    <div className="ml-4">
                      <div className="text-sm font-bold text-gray-900">
                        {user.name || "N/A"}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600 font-medium">
                  {user.email}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-bold">
                  {phoneWithCountry(user.mobile)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs font-bold uppercase tracking-wider text-gray-500">
                  <span className="px-2.5 py-1 bg-gray-100 rounded-md border border-gray-200">
                    {user.role}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-bold">
                  {orderCountOf(user)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 font-medium">
                  {new Date(user.createdAt).toLocaleDateString("en-IN")}
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <span
                    className={`px-2.5 py-1 inline-flex text-[10px] font-black uppercase tracking-wider rounded-full border ${
                      user.isActive
                        ? "bg-green-50 text-green-700 border-green-200"
                        : "bg-red-50 text-red-700 border-red-200"
                    }`}
                  >
                    {user.isActive ? "Active" : "Inactive"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibleUsers.length === 0 && (
          <div className="p-12 text-center text-gray-500">
            {users.length === 0 ? "No users found." : "No users match these filters."}
          </div>
        )}
      </div>
    </div>
  );
};

export default UserManagement;
