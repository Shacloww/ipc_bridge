local g_cmdId = 0;
local IPC_OUT_DIR = "mods/ipc/out/";
local IPC_IN_DIR  = "mods/ipc/in/";

function _ensureDir(path) {
    return true;
}

function writeText(path, text) {
    local f = file(path, "w");
    f.writestr(text);
    f.close();
}

function readText(path) {
    local f = file(path, "r");
    local t = f.readn(f.len());
    f.close();
    return t;
}

function atomicWriteJson(dir, baseName, obj) {
    local tmp = dir + baseName + ".tmp";
    local dest = dir + baseName + ".json";
    local s = ::JSONEncode(obj);
    writeText(tmp, s);
    if (::isfunction(::rename)) {
        ::rename(tmp, dest);
    } else {
        writeText(dest, s);
        ::remove(tmp);
    }
    return dest;
}

function sendCommand(type, payload) {
    g_cmdId += 1;
    local id = g_cmdId.tostring();
    local cmd = { id = id, type = type, payload = payload };
    _ensureDir(IPC_OUT_DIR);
    local path = atomicWriteJson(IPC_OUT_DIR, "cmd-" + id, cmd);
    return id;
}

function tryGetResponse(id) {
    local path = IPC_IN_DIR + "resp-" + id + ".json";
    try {
        local t = readText(path);
        ::remove(path);
        return ::JSONDecode(t);
    } catch(e) {
        return null;
    }
}

function requestPathAndHandle(fromX, fromY, toX, toY, onResult) {
    local id = sendCommand("calc_path", { from = [fromX, fromY], to = [toX, toY] });
    return id;
}

function pollResponses(callback) {
    if (!::isfunction(::listdirectory)) {
        return;
    }
    local files = listdirectory(IPC_IN_DIR);
    foreach (f in files) {
        if (f.find("resp-") == 0 && f.slice(-5) == ".json") {
            try {
                local t = readText(IPC_IN_DIR + f);
                ::remove(IPC_IN_DIR + f);
                local resp = ::JSONDecode(t);
                if (callback) callback(resp);
            } catch(e) {
            }
        }
    }
}
