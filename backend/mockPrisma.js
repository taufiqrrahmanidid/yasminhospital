const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const SEED_FILE = path.join(__dirname, 'seed', 'data.json');

const MODEL_SPECS = {
  adminUser: { idField: 'id', seedKey: 'adminUsers' },
  adminDeviceLicense: { idField: 'id', seedKey: 'adminDeviceLicenses' },
  registrationInvite: { idField: 'id', seedKey: 'registrationInvites' },
  pendaftaran: { idField: 'id', seedKey: 'pendaftaran' },
  patient: { idField: 'id', seedKey: 'patients' },
  hospitalInfo: { idField: 'id', seedKey: 'hospitalInfo' },
  polyclinic: { idField: 'code', seedKey: 'polyclinics' },
  specialist: { idField: 'code', seedKey: 'specialists' },
  doctor: { idField: 'id', seedKey: 'doctors' },
  bankAccount: { idField: 'id', seedKey: 'bankAccounts' },
  room: { idField: 'id', seedKey: 'rooms' },
  socialMedia: { idField: 'id', seedKey: 'socialMedia' },
  socialFeed: { idField: 'id', seedKey: 'socialFeeds' },
  announcement: { idField: 'id', seedKey: 'announcements' },
  googleReview: { idField: 'id', seedKey: 'googleReviews' },
  article: { idField: 'id', seedKey: 'articles' },
  queueLog: { idField: 'id', seedKey: 'queueLogs' },
  patientFeedback: { idField: 'id', seedKey: 'patientFeedbacks' },
  systemSetting: { idField: 'key', seedKey: 'systemSettings' },
  systemSettingLog: { idField: 'id', seedKey: 'systemSettingLogs' },
  insurancePartner: { idField: 'id', seedKey: 'insurancePartners' },
  kpiRecord: { idField: 'id', seedKey: 'kpiRecords' },
  clinicService: { idField: 'id', seedKey: 'clinicServices' },
  facility: { idField: 'id', seedKey: 'facilities' },
  communityClub: { idField: 'id', seedKey: 'communityClubs' },
  auditLog: { idField: 'id', seedKey: 'auditLogs' },
  specialistCategory: { idField: 'id', seedKey: 'specialistCategories' },
};

// Shared singleton in-memory store across all PrismaClient instances
const globalStore = {};

function initStore() {
  if (Object.keys(globalStore).length > 0) return;
  for (const model of Object.keys(MODEL_SPECS)) {
    globalStore[model] = [];
  }
  try {
    if (fs.existsSync(SEED_FILE)) {
      const raw = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
      const data = raw.data || raw || {};
      for (const [model, spec] of Object.entries(MODEL_SPECS)) {
        const items = data[spec.seedKey];
        if (Array.isArray(items)) {
          globalStore[model] = items.map((item) => ({ ...item }));
        }
      }
      console.log('[MOCK PRISMA] Loaded seed data from backend/seed/data.json');
    }
  } catch (err) {
    console.warn('[MOCK PRISMA] Failed to load seed/data.json:', err.message);
  }
}

function toComparable(val) {
  if (val instanceof Date) return val.getTime();
  if (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(val)) {
    const t = Date.parse(val);
    if (!Number.isNaN(t)) return t;
  }
  return val;
}

function matchCondition(recordVal, cond) {
  if (cond === undefined) return true;
  if (cond === null || typeof cond !== 'object' || cond instanceof Date) {
    return toComparable(recordVal) === toComparable(cond);
  }
  const hasOp = Object.keys(cond).some((k) =>
    ['equals', 'in', 'notIn', 'not', 'lt', 'lte', 'gt', 'gte', 'contains', 'startsWith', 'endsWith', 'mode'].includes(k)
  );
  if (!hasOp) {
    return JSON.stringify(recordVal) === JSON.stringify(cond);
  }
  const insensitive = cond.mode === 'insensitive';
  if ('equals' in cond) {
    if (insensitive && typeof recordVal === 'string' && typeof cond.equals === 'string') {
      if (recordVal.toLowerCase() !== cond.equals.toLowerCase()) return false;
    } else if (toComparable(recordVal) !== toComparable(cond.equals)) {
      return false;
    }
  }
  if ('in' in cond && Array.isArray(cond.in)) {
    if (!cond.in.some((v) => toComparable(v) === toComparable(recordVal))) return false;
  }
  if ('notIn' in cond && Array.isArray(cond.notIn)) {
    if (cond.notIn.some((v) => toComparable(v) === toComparable(recordVal))) return false;
  }
  if ('not' in cond) {
    if (cond.not === null) {
      if (recordVal === null || recordVal === undefined) return false;
    } else if (typeof cond.not === 'object') {
      if (matchCondition(recordVal, cond.not)) return false;
    } else if (toComparable(recordVal) === toComparable(cond.not)) {
      return false;
    }
  }
  if ('gt' in cond && !(toComparable(recordVal) > toComparable(cond.gt))) return false;
  if ('gte' in cond && !(toComparable(recordVal) >= toComparable(cond.gte))) return false;
  if ('lt' in cond && !(toComparable(recordVal) < toComparable(cond.lt))) return false;
  if ('lte' in cond && !(toComparable(recordVal) <= toComparable(cond.lte))) return false;
  if ('contains' in cond) {
    const a = String(recordVal ?? '');
    const b = String(cond.contains ?? '');
    if (insensitive ? !a.toLowerCase().includes(b.toLowerCase()) : !a.includes(b)) return false;
  }
  if ('startsWith' in cond) {
    const a = String(recordVal ?? '');
    const b = String(cond.startsWith ?? '');
    if (insensitive ? !a.toLowerCase().startsWith(b.toLowerCase()) : !a.startsWith(b)) return false;
  }
  if ('endsWith' in cond) {
    const a = String(recordVal ?? '');
    const b = String(cond.endsWith ?? '');
    if (insensitive ? !a.toLowerCase().endsWith(b.toLowerCase()) : !a.endsWith(b)) return false;
  }
  return true;
}

function matchWhere(record, where) {
  if (!where || Object.keys(where).length === 0) return true;
  for (const [key, cond] of Object.entries(where)) {
    if (cond === undefined) continue;
    if (key === 'AND') {
      const list = Array.isArray(cond) ? cond : [cond];
      if (!list.every((sub) => matchWhere(record, sub))) return false;
      continue;
    }
    if (key === 'OR') {
      const list = Array.isArray(cond) ? cond : [cond];
      if (!list.some((sub) => matchWhere(record, sub))) return false;
      continue;
    }
    if (key === 'NOT') {
      const list = Array.isArray(cond) ? cond : [cond];
      if (list.some((sub) => matchWhere(record, sub))) return false;
      continue;
    }
    // Support compound unique keys like kpiCode_metricKey_periodDate
    if (key.includes('_') && !(key in record) && cond && typeof cond === 'object' && !Array.isArray(cond)) {
      if (!matchWhere(record, cond)) return false;
      continue;
    }
    if (!matchCondition(record[key], cond)) return false;
  }
  return true;
}

function applySelect(record, select) {
  if (!select) return { ...record };
  const out = {};
  for (const [k, v] of Object.entries(select)) {
    if (v) out[k] = record[k];
  }
  return out;
}

function applyOrderBy(items, orderBy) {
  if (!orderBy) return items;
  const orders = Array.isArray(orderBy) ? orderBy : [orderBy];
  return [...items].sort((a, b) => {
    for (const ord of orders) {
      for (const [field, dir] of Object.entries(ord)) {
        if (typeof dir !== 'string') continue;
        const va = toComparable(a[field]);
        const vb = toComparable(b[field]);
        if (va === vb) continue;
        if (va == null) return dir === 'asc' ? -1 : 1;
        if (vb == null) return dir === 'asc' ? 1 : -1;
        return dir === 'asc' ? (va < vb ? -1 : 1) : (va > vb ? -1 : 1);
      }
    }
    return 0;
  });
}

function createModelDelegate(modelName, spec) {
  const getTable = () => globalStore[modelName];

  const withDefaults = (data) => {
    const now = new Date();
    const row = { ...data };
    if (!row[spec.idField]) {
      row[spec.idField] = crypto.randomUUID();
    }
    if (row.createdAt === undefined) row.createdAt = now;
    if (row.updatedAt === undefined) row.updatedAt = now;
    return row;
  };

  return {
    async findMany(args = {}) {
      let rows = getTable().filter((r) => matchWhere(r, args.where));
      if (args.orderBy) rows = applyOrderBy(rows, args.orderBy);
      if (typeof args.skip === 'number') rows = rows.slice(args.skip);
      if (typeof args.take === 'number') rows = rows.slice(0, args.take);
      return rows.map((r) => applySelect(r, args.select));
    },

    async findFirst(args = {}) {
      let rows = getTable().filter((r) => matchWhere(r, args.where));
      if (args.orderBy) rows = applyOrderBy(rows, args.orderBy);
      return rows[0] ? applySelect(rows[0], args.select) : null;
    },

    async findUnique(args = {}) {
      const row = getTable().find((r) => matchWhere(r, args.where));
      return row ? applySelect(row, args.select) : null;
    },

    async count(args = {}) {
      return getTable().filter((r) => matchWhere(r, args.where)).length;
    },

    async create({ data, select }) {
      const row = withDefaults(data);
      getTable().push(row);
      return applySelect(row, select);
    },

    async update({ where, data, select }) {
      const table = getTable();
      const idx = table.findIndex((r) => matchWhere(r, where));
      if (idx === -1) {
        const err = new Error(`Record not found in ${modelName}`);
        err.code = 'P2025';
        throw err;
      }
      const next = { ...table[idx], ...data, updatedAt: new Date() };
      table[idx] = next;
      return applySelect(next, select);
    },

    async updateMany({ where, data }) {
      const table = getTable();
      let count = 0;
      for (let i = 0; i < table.length; i++) {
        if (matchWhere(table[i], where)) {
          table[i] = { ...table[i], ...data, updatedAt: new Date() };
          count++;
        }
      }
      return { count };
    },

    async upsert({ where, update, create, select }) {
      const table = getTable();
      const idx = table.findIndex((r) => matchWhere(r, where));
      if (idx !== -1) {
        const next = { ...table[idx], ...update, updatedAt: new Date() };
        table[idx] = next;
        return applySelect(next, select);
      }
      const row = withDefaults(create);
      table.push(row);
      return applySelect(row, select);
    },

    async delete({ where }) {
      const table = getTable();
      const idx = table.findIndex((r) => matchWhere(r, where));
      if (idx === -1) {
        const err = new Error(`Record not found in ${modelName}`);
        err.code = 'P2025';
        throw err;
      }
      const [removed] = table.splice(idx, 1);
      return { ...removed };
    },

    async deleteMany({ where } = {}) {
      const table = getTable();
      if (!where || Object.keys(where).length === 0) {
        const count = table.length;
        globalStore[modelName] = [];
        return { count };
      }
      const remaining = [];
      let count = 0;
      for (const row of table) {
        if (matchWhere(row, where)) count++;
        else remaining.push(row);
      }
      globalStore[modelName] = remaining;
      return { count };
    },

    async aggregate({ where, _avg, _sum, _min, _max, _count } = {}) {
      const rows = getTable().filter((r) => matchWhere(r, where));
      const result = {};
      if (_count) {
        if (_count === true) result._count = rows.length;
        else {
          result._count = {};
          for (const f of Object.keys(_count)) {
            result._count[f] = rows.filter((r) => r[f] != null).length;
          }
        }
      }
      if (_avg) {
        result._avg = {};
        for (const f of Object.keys(_avg)) {
          const vals = rows.map((r) => Number(r[f])).filter((n) => !Number.isNaN(n));
          result._avg[f] = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
        }
      }
      if (_sum) {
        result._sum = {};
        for (const f of Object.keys(_sum)) {
          const vals = rows.map((r) => Number(r[f])).filter((n) => !Number.isNaN(n));
          result._sum[f] = vals.length ? vals.reduce((a, b) => a + b, 0) : null;
        }
      }
      if (_min) {
        result._min = {};
        for (const f of Object.keys(_min)) {
          const vals = rows.map((r) => r[f]).filter((v) => v != null);
          result._min[f] = vals.length ? vals.sort()[0] : null;
        }
      }
      if (_max) {
        result._max = {};
        for (const f of Object.keys(_max)) {
          const vals = rows.map((r) => r[f]).filter((v) => v != null);
          result._max[f] = vals.length ? vals.sort()[vals.length - 1] : null;
        }
      }
      return result;
    },

    async groupBy({ by = [], where, _count, orderBy, take } = {}) {
      const rows = getTable().filter((r) => matchWhere(r, where));
      const groups = new Map();
      for (const r of rows) {
        const keyObj = {};
        for (const field of by) keyObj[field] = r[field] ?? null;
        const mapKey = JSON.stringify(keyObj);
        if (!groups.has(mapKey)) {
          groups.set(mapKey, { ...keyObj, _items: [] });
        }
        groups.get(mapKey)._items.push(r);
      }
      let out = Array.from(groups.values()).map((g) => {
        const res = {};
        for (const field of by) res[field] = g[field];
        if (_count) {
          if (_count === true) res._count = g._items.length;
          else {
            res._count = {};
            for (const f of Object.keys(_count)) {
              res._count[f] = g._items.filter((item) => item[f] != null).length;
            }
          }
        }
        return res;
      });
      if (orderBy && orderBy._count) {
        const [countField, dir] = Object.entries(orderBy._count)[0] || [];
        if (countField) {
          out.sort((a, b) => {
            const va = a._count?.[countField] ?? 0;
            const vb = b._count?.[countField] ?? 0;
            return dir === 'asc' ? va - vb : vb - va;
          });
        }
      }
      if (typeof take === 'number') out = out.slice(0, take);
      return out;
    },
  };
}

class PrismaClient {
  constructor() {
    initStore();
    for (const [modelName, spec] of Object.entries(MODEL_SPECS)) {
      this[modelName] = createModelDelegate(modelName, spec);
    }
  }

  async $connect() {}
  async $disconnect() {}
  async $transaction(fnOrOps) {
    if (typeof fnOrOps === 'function') {
      return await fnOrOps(this);
    }
    if (Array.isArray(fnOrOps)) {
      return await Promise.all(fnOrOps);
    }
    return null;
  }
}

module.exports = { PrismaClient };
