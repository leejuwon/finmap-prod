"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");

function powershell(script, target) {
  const systemRoot = process.env.SystemRoot || "C:\\Windows";
  const shell = path.join(systemRoot, "System32/WindowsPowerShell/v1.0/powershell.exe");
  const environment = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
    /^(SystemRoot|windir|temp|tmp|userprofile|localappdata|appdata|path|pathext)$/i.test(key)));
  execFileSync(shell, ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(script, "utf16le").toString("base64")], {
    env: { ...environment, FINMAP_OAUTH_TARGET: target }, stdio: "ignore", windowsHide: true, timeout: 15000,
  });
}

function openWindowsBrowser(url) {
  powershell("$ErrorActionPreference = 'Stop'; Start-Process -FilePath $env:FINMAP_OAUTH_TARGET", url);
}

function fileKey(file) {
  return process.platform === "win32" ? file.toLowerCase() : file;
}

function secretFile(file, repository, { missingAllowed = false } = {}) {
  if (!path.isAbsolute(file) || (process.platform === "win32" && !/^[a-z]:[\\/]/i.test(file))) {
    throw new Error("OAUTH_SECRET_PATH_MUST_BE_LOCAL_ABSOLUTE");
  }
  const absolute = path.resolve(file);
  const directory = fs.realpathSync(path.dirname(absolute));
  const root = fileKey(fs.realpathSync(repository));
  for (let dir = directory; ; dir = path.dirname(dir)) {
    if (fileKey(dir) === root || fs.existsSync(path.join(dir, ".git"))) {
      throw new Error("OAUTH_SECRET_PATH_INSIDE_GIT");
    }
    if (dir === path.dirname(dir)) break;
  }
  const canonical = path.join(directory, path.basename(absolute));
  const stat = fs.lstatSync(canonical, { throwIfNoEntry: false });
  if (!stat && missingAllowed) return canonical;
  if (!stat?.isFile() || stat.nlink !== 1 || fileKey(fs.realpathSync(canonical)) !== fileKey(canonical)) {
    throw new Error("OAUTH_SECRET_FILE_INVALID");
  }
  return canonical;
}

const WINDOWS_ACL = `
$ErrorActionPreference = 'Stop'
$tokenPath = $env:FINMAP_OAUTH_TARGET
$sid = [System.Security.Principal.WindowsIdentity]::GetCurrent().User
`;
const SET_ACL = `
$acl = New-Object System.Security.AccessControl.FileSecurity
$acl.SetOwner($sid)
$acl.SetAccessRuleProtection($true, $false)
$rule = New-Object System.Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'Allow')
$acl.AddAccessRule($rule)
Set-Acl -LiteralPath $tokenPath -AclObject $acl
`;
const SET_DIRECTORY_ACL = `
$acl = New-Object System.Security.AccessControl.DirectorySecurity
$acl.SetOwner($sid)
$acl.SetAccessRuleProtection($true, $false)
$rule = New-Object System.Security.AccessControl.FileSystemAccessRule($sid, 'FullControl', 'ContainerInherit,ObjectInherit', 'None', 'Allow')
$acl.AddAccessRule($rule)
Set-Acl -LiteralPath $tokenPath -AclObject $acl
`;
const CHECK_ACL = `
$acl = Get-Acl -LiteralPath $tokenPath
$type = [System.Security.Principal.SecurityIdentifier]
$rules = $acl.GetAccessRules($true, $true, $type)
if (!$acl.AreAccessRulesProtected -or $acl.GetOwner($type).Value -ne $sid.Value -or $rules.Count -ne 1) { exit 1 }
$rule = $rules[0]
if ($rule.IsInherited -or $rule.IdentityReference.Value -ne $sid.Value -or
    $rule.AccessControlType -ne 'Allow' -or $rule.FileSystemRights -ne 'FullControl') { exit 1 }
`;

function tokenPermissions(file, secure = false) {
  try {
    if (process.platform === "win32") {
      powershell(WINDOWS_ACL + (secure ? SET_ACL : "") + CHECK_ACL, file);
    } else {
      const stat = fs.statSync(file);
      if ((stat.mode & 0o077) !== 0 || stat.uid !== process.getuid()) throw new Error();
    }
  } catch {
    throw new Error("OAUTH_TOKEN_FILE_PERMISSIONS_INVALID");
  }
}

function saveToken(file, record) {
  const stage = fs.mkdtempSync(path.join(path.dirname(file), ".finmap-oauth-"));
  const temporary = path.join(stage, "token.tmp");
  try {
    if (process.platform === "win32") {
      try { powershell(WINDOWS_ACL + SET_DIRECTORY_ACL + CHECK_ACL, stage); }
      catch { throw new Error("OAUTH_TOKEN_FILE_PERMISSIONS_INVALID"); }
    }
    const fd = fs.openSync(temporary, "wx", 0o600);
    try {
      tokenPermissions(temporary, true);
      fs.writeFileSync(fd, JSON.stringify(record) + "\n");
      fs.fsyncSync(fd);
    } finally {
      fs.closeSync(fd);
    }
    fs.renameSync(temporary, file);
  } finally {
    fs.rmSync(temporary, { force: true });
    fs.rmdirSync(stage);
  }
}

module.exports = { secretFile, fileKey, tokenPermissions, saveToken, openWindowsBrowser };
