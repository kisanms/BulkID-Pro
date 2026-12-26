const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');

const PRODUCT_ID = 'BulkID Pro';
const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Live license portal endpoint (single POST endpoint discriminated by `action`)
const API_CONFIG = {
  endpointUrl:
    process.env.BULKID_LICENSE_API_URL ||
    'https://kirana-license-harbor.lovable.app/api/public/license-api',
  timeoutMs: 12000,
};

let storageDir = os.tmpdir();
let cachedMachineId = null;

/**
 * Configure the Electron userData directory for encrypted license cache storage.
 */
function initLicenseClient(userDataPath) {
  if (userDataPath) {
    storageDir = userDataPath;
  }
}

function getCacheFilePath() {
  return path.join(storageDir, 'bulkid_license.enc');
}

/**
 * Generate a stable, read-only hardware UUID via node-machine-id.
 */
function getMachineId() {
  if (cachedMachineId) return cachedMachineId;
  try {
    const { machineIdSync } = require('node-machine-id');
    cachedMachineId = machineIdSync(true);
    return cachedMachineId;
  } catch {
    const raw = `${os.hostname()}|${os.platform()}|${os.arch()}|${os.userInfo().username}`;
    cachedMachineId = crypto.createHash('sha256').update(raw).digest('hex');
    return cachedMachineId;
  }
}

function deriveEncryptionKey() {
  const secret = `${getMachineId()}::${PRODUCT_ID}::local-cache-v1`;
  return crypto.createHash('sha256').update(secret).digest();
}

function writeEncryptedCache(payload) {
  try {
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }
    const key = deriveEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
    const plaintext = JSON.stringify(payload);
    const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
    const authTag = cipher.getAuthTag();
    const envelope = {
      v: 1,
      iv: iv.toString('base64'),
      tag: authTag.toString('base64'),
      data: encrypted.toString('base64'),
    };
    fs.writeFileSync(getCacheFilePath(), JSON.stringify(envelope), 'utf8');
  } catch (err) {
    console.error('[licenseClient] Failed to write cache:', err.message);
  }
}

function readEncryptedCache() {
  try {
    const filePath = getCacheFilePath();
    if (!fs.existsSync(filePath)) return null;
    const envelope = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    const key = deriveEncryptionKey();
    const iv = Buffer.from(envelope.iv, 'base64');
    const authTag = Buffer.from(envelope.tag, 'base64');
    const encrypted = Buffer.from(envelope.data, 'base64');
    const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
    decipher.setAuthTag(authTag);
    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);
    return JSON.parse(decrypted.toString('utf8'));
  } catch {
    return null;
  }
}

function clearLocalCache() {
  try {
    const filePath = getCacheFilePath();
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch (err) {
    console.error('[licenseClient] Failed to clear cache:', err.message);
  }
}

async function postAction(payload) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), API_CONFIG.timeoutMs);
  try {
    const response = await fetch(API_CONFIG.endpointUrl, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const text = await response.text();
    let json = null;
    try {
      json = text ? JSON.parse(text) : null;
    } catch {
      json = null;
    }
    return { ok: response.ok, status: response.status, data: json, rawText: text };
  } finally {
    clearTimeout(timer);
  }
}

function normalizeRemoteStatus(data) {
  if (!data || typeof data !== 'object') return null;

  // Handle common boolean flags returned by license APIs
  if (data.valid === true || data.approved === true) return 'active';
  if (data.blocked === true) return 'blocked';
  if (data.expired === true) return 'expired';

  const raw =
    data.status ||
    data.license?.status ||
    data.state ||
    data.license_status ||
    '';
  const s = String(raw).trim().toLowerCase();

  if (['active', 'approved', 'licensed', 'valid'].includes(s)) return 'active';
  if (['pending', 'waiting', 'requested', 'review', 'unapproved'].includes(s)) return 'pending';
  if (['blocked', 'suspended', 'revoked', 'rejected', 'banned'].includes(s)) return 'blocked';
  if (['expired', 'inactive'].includes(s)) return 'expired';
  if (['deleted', 'not_found'].includes(s)) return 'unactivated';
  return null;
}

function extractLicenseKey(data) {
  if (!data || typeof data !== 'object') return null;
  return (
    data.license_key ||
    data.licenseKey ||
    data.key ||
    data.license?.license_key ||
    data.license?.key ||
    null
  );
}

function extractExpiryDate(data) {
  if (!data || typeof data !== 'object') return null;
  return (
    data.expires_at ||
    data.expiresAt ||
    data.expiry_date ||
    data.valid_until ||
    data.end_date ||
    data.license?.expires_at ||
    data.license?.expiresAt ||
    data.license?.expiry_date ||
    data.license?.valid_until ||
    null
  );
}

function extractRegistration(data, fallback) {
  const src = data?.license && typeof data.license === 'object' ? data.license : data;
  if (!src || typeof src !== 'object') return fallback || null;
  const shopName = src.shop_name || src.shopName || fallback?.shopName || '';
  const ownerName = src.owner_name || src.ownerName || fallback?.ownerName || '';
  const mobile = src.mobile || fallback?.mobile || '';
  const city = src.city || fallback?.city || '';
  const gstNumber = src.gst_number || src.gstNumber || fallback?.gstNumber || '';
  const planRequested = src.plan_requested || src.planRequested || fallback?.planRequested || '';
  if (!shopName && !ownerName && !mobile) return fallback || null;
  return { shopName, ownerName, mobile, city, gstNumber, planRequested };
}

function evaluateOfflineGrace(cache) {
  if (!cache || cache.status !== 'active') return null;
  const elapsed = Date.now() - (Number(cache.lastChecked) || 0);
  if (elapsed <= OFFLINE_GRACE_MS) {
    const remainingMs = OFFLINE_GRACE_MS - elapsed;
    const graceDaysLeft = Math.max(1, Math.ceil(remainingMs / (24 * 60 * 60 * 1000)));
    return {
      ...cache,
      machineId: getMachineId(),
      product: PRODUCT_ID,
      offlineGrace: true,
      graceDaysLeft,
    };
  }
  return {
    ...cache,
    status: 'sync_required',
    machineId: getMachineId(),
    product: PRODUCT_ID,
    offlineGrace: false,
    graceDaysLeft: 0,
    message: '7-day offline limit reached. Please connect to internet to verify license.',
  };
}

/**
 * Get current license status from local encrypted cache (fast, safe for startup).
 */
function getLicenseStatus() {
  const machineId = getMachineId();
  const cache = readEncryptedCache();

  if (!cache) {
    return {
      status: 'unactivated',
      plan: 'Not Activated',
      product: PRODUCT_ID,
      machineId,
      licenseKey: null,
      maxDemoCards: 10,
      offlineGrace: false,
      graceDaysLeft: 0,
      lastChecked: null,
      registration: null,
    };
  }

  if (cache.status === 'active') {
    const elapsed = Date.now() - (Number(cache.lastChecked) || 0);
    if (elapsed > OFFLINE_GRACE_MS) {
      return {
        ...cache,
        status: 'sync_required',
        machineId,
        product: PRODUCT_ID,
        offlineGrace: false,
        graceDaysLeft: 0,
      };
    }
    const graceDaysLeft = Math.max(
      1,
      Math.ceil((OFFLINE_GRACE_MS - elapsed) / (24 * 60 * 60 * 1000))
    );
    return {
      ...cache,
      machineId,
      product: PRODUCT_ID,
      offlineGrace: false,
      graceDaysLeft,
    };
  }

  return {
    ...cache,
    machineId,
    product: PRODUCT_ID,
    maxDemoCards: 10,
  };
}

/**
 * Enable local Sales Demo Mode (Max 10 Cards with Watermark).
 */
function enableDemoMode() {
  const prev = readEncryptedCache();
  const payload = {
    status: 'demo',
    plan: 'Demo Mode',
    product: PRODUCT_ID,
    machineId: getMachineId(),
    licenseKey: prev?.licenseKey || null,
    maxDemoCards: 10,
    lastChecked: Date.now(),
    registration: prev?.registration || null,
  };
  writeEncryptedCache(payload);
  return payload;
}

/**
 * Fetch available plans from the live portal (`action: "get_plans"`).
 */
async function getPlans() {
  const res = await postAction({ action: 'get_plans' });
  if (res.ok && res.data) return res.data;
  return null;
}

/**
 * Submit registration details via `action: "register"` with snake_case fields
 * expected by `https://kirana-license-harbor.lovable.app/api/public/license-api`.
 */
async function registerLicense(formData) {
  const machineId = getMachineId();
  const registration = {
    shopName: String(formData.shopName || '').trim(),
    ownerName: String(formData.ownerName || '').trim(),
    mobile: String(formData.mobile || '').trim(),
    city: String(formData.city || '').trim(),
    gstNumber: String(formData.gstNumber || '').trim(),
    planRequested: formData.planRequested || 'Yearly',
  };

  if (!registration.shopName || !registration.ownerName || !registration.mobile || !registration.city) {
    throw new Error('Shop Name, Owner Name, Mobile Number, and City are required.');
  }

  const requestBody = {
    action: 'register',
    machine_id: machineId,
    shop_name: registration.shopName,
    owner_name: registration.ownerName,
    mobile: registration.mobile,
    city: registration.city,
    gst_number: registration.gstNumber || undefined,
    plan: registration.planRequested,
    plan_requested: registration.planRequested,
    product: PRODUCT_ID,
    app_name: PRODUCT_ID,
    app_version: '1.0.0',
    platform: os.platform(),
  };

  const prev = readEncryptedCache();
  let remoteStatus = 'pending';
  let remoteMessage = 'Registration submitted! Waiting for admin approval.';
  let plan = registration.planRequested;
  let licenseKey = prev?.licenseKey || null;
  let expiresAt = null;
  let submittedOnline = false;

  try {
    const res = await postAction(requestBody);

    if (res.ok && res.data) {
      submittedOnline = true;
      remoteStatus = normalizeRemoteStatus(res.data) || 'pending';
      licenseKey = extractLicenseKey(res.data) || licenseKey;
      plan = res.data.plan || res.data.license?.plan || registration.planRequested;
      expiresAt = extractExpiryDate(res.data) || null;
      remoteMessage = res.data.message || remoteMessage;
    } else {
      remoteMessage =
        res.data?.message ||
        res.data?.error ||
        `Server returned HTTP ${res.status}. Request saved locally — click Check Approval Status to retry.`;
    }
  } catch {
    remoteMessage =
      'Could not reach license server right now (offline). Details saved — click Check Approval Status once online.';
  }

  const state = {
    status: remoteStatus,
    plan,
    product: PRODUCT_ID,
    machineId,
    licenseKey,
    expiresAt,
    lastChecked: Date.now(),
    registration,
    submittedOnline,
    message: remoteMessage,
    maxDemoCards: 10,
  };

  writeEncryptedCache(state);
  return state;
}

/**
 * Poll/check license approval status via `action: "verify"` (or re-submit `register`
 * if no license_key has been issued yet). Enforces 7-day offline grace cache.
 */
async function checkApprovalStatus() {
  const machineId = getMachineId();
  const cache = readEncryptedCache();

  try {
    let res;
    if (cache?.licenseKey) {
      res = await postAction({
        action: 'verify',
        machine_id: machineId,
        license_key: cache.licenseKey,
        product: PRODUCT_ID,
      });
    } else if (cache?.registration?.shopName && cache?.registration?.mobile) {
      // No license_key yet (e.g. saved while offline or prior endpoint error) — sync via register
      res = await postAction({
        action: 'register',
        machine_id: machineId,
        shop_name: cache.registration.shopName,
        owner_name: cache.registration.ownerName || cache.registration.shopName,
        mobile: cache.registration.mobile,
        city: cache.registration.city || '',
        gst_number: cache.registration.gstNumber || undefined,
        plan: cache.registration.planRequested || 'Yearly',
        plan_requested: cache.registration.planRequested || 'Yearly',
        product: PRODUCT_ID,
        app_name: PRODUCT_ID,
        app_version: '1.0.0',
        platform: os.platform(),
      });
    } else {
      return getLicenseStatus();
    }

    if (res.ok && res.data) {
      const normalized = normalizeRemoteStatus(res.data);
      const newKey = extractLicenseKey(res.data) || cache?.licenseKey || null;
      if (normalized) {
        const updated = {
          ...(cache || {}),
          status: normalized,
          licenseKey: newKey,
          plan: res.data.plan || res.data.license?.plan || cache?.plan || cache?.registration?.planRequested || 'Pro',
          product: PRODUCT_ID,
          machineId,
          expiresAt: extractExpiryDate(res.data) || cache?.expiresAt || null,
          registration: extractRegistration(res.data, cache?.registration),
          lastChecked: Date.now(),
          offlineGrace: false,
          graceDaysLeft: 7,
          message:
            res.data.message ||
            (normalized === 'active'
              ? 'License Active!'
              : normalized === 'blocked'
              ? 'Your license has been blocked by admin.'
              : normalized === 'expired'
              ? 'Your license has expired. Please renew.'
              : 'Waiting for admin approval.'),
        };
        writeEncryptedCache(updated);
        return updated;
      }
      // Even if status string wasn't mapped, store any issued license key
      if (newKey) {
        const updated = {
          ...(cache || {}),
          licenseKey: newKey,
          lastChecked: Date.now(),
          message: res.data.message || 'Waiting for admin approval.',
        };
        writeEncryptedCache(updated);
        return updated;
      }
    }

    if (res.status === 403 || res.status === 401) {
      const blocked = {
        ...(cache || {}),
        status: 'blocked',
        machineId,
        product: PRODUCT_ID,
        lastChecked: Date.now(),
        message: res.data?.message || res.data?.error || 'License access denied by server.',
      };
      writeEncryptedCache(blocked);
      return blocked;
    }

    const grace = evaluateOfflineGrace(cache);
    if (grace) return grace;
    return {
      ...getLicenseStatus(),
      message: res.data?.message || res.data?.error || `Unable to verify status (HTTP ${res.status}).`,
    };
  } catch {
    const grace = evaluateOfflineGrace(cache);
    if (grace) return grace;
    return {
      ...getLicenseStatus(),
      offlineGrace: false,
      message: 'No internet connection. Please check your network and try again.',
    };
  }
}

/**
 * Notify the API via `action: "delete_account"` and wipe local encrypted license cache.
 */
async function deactivateLicense(reason = '') {
  const machineId = getMachineId();
  const cache = readEncryptedCache();
  try {
    if (cache?.licenseKey) {
      await postAction({
        action: 'delete_account',
        machine_id: machineId,
        license_key: cache.licenseKey,
        reason: String(reason || '').trim() || undefined,
        product: PRODUCT_ID,
      });
    }
  } catch {
    // Always clear local license cache even if offline
  }

  clearLocalCache();
  return getLicenseStatus();
}

module.exports = {
  PRODUCT_ID,
  OFFLINE_GRACE_MS,
  API_CONFIG,
  initLicenseClient,
  getMachineId,
  getLicenseStatus,
  getPlans,
  enableDemoMode,
  registerLicense,
  checkApprovalStatus,
  deactivateLicense,
};
