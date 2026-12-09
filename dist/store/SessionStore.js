"use strict";
/*
 * Copyright 2022 SpinalCom - www.spinalcom.com
 *
 * This file is part of SpinalCore.
 *
 * Please read all of the following terms and conditions
 * of the Free Software license Agreement ("Agreement")
 * carefully.
 *
 * This Agreement is a legally binding contract between
 * the Licensee (as defined below) and SpinalCom that
 * sets forth the terms and conditions that govern your
 * use of the Program. By installing and/or using the
 * Program, you agree to abide by all the terms and
 * conditions stated or referenced herein.
 *
 * If you do not agree to abide by these terms and
 * conditions, do not demonstrate your acceptance and do
 * not install or use the Program.
 * You should have received a copy of the license along
 * with this file. If not, see
 * <http://resources.spinalcom.com/licenses.pdf>.
 */
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.SessionStore = void 0;
const spinal_core_connectorjs_1 = require("spinal-core-connectorjs");
const path = __importStar(require("path"));
const models_1 = require("../models");
const cron = __importStar(require("node-cron"));
const storeName = 'pubsubStore.db';
class SessionStore {
    constructor() { }
    static getInstance() {
        if (!this.instance)
            this.instance = new SessionStore();
        return this.instance;
    }
    init(connect) {
        return this._loadOrMakeConfigFile(connect).then((store) => {
            this.store = store;
            // this.test()
            this._scheduleReInit();
            return store;
        });
    }
    async getSubscribedData(userId) {
        if (!this.store)
            return [];
        const data = await this.store.getUserStoreLst(userId);
        return (data && data.get()) || [];
    }
    async saveSubscriptionData(userId, data) {
        // return this.store.addToStore(userId, data); // uncomment this line to save data
        return;
    }
    deleteSubscriptionData(userId, data) {
        if (!Array.isArray(data))
            data = [data];
        // return data.map((id) => this.store.deleteToStore(userId, id)); // uncomment this line to delete data
    }
    _loadOrMakeConfigFile(connect) {
        return new Promise((resolve, reject) => {
            spinal_core_connectorjs_1.spinalCore.load(connect, path.resolve(`/etc/${storeName}`), (store) => resolve(store), () => connect.load_or_make_dir('/etc', (directory) => {
                resolve(this._createFile(directory, storeName));
            }));
        });
    }
    _createFile(directory, fileName) {
        const store = new models_1.PubSubStore();
        directory.force_add_file(fileName, store, { model_type: 'store' });
        return store;
    }
    _scheduleReInit() {
        cron.schedule('0 0 23 * * *', () => {
            this._reInitializeStore();
        });
    }
    _reInitializeStore() {
        if (!this.store)
            return;
        console.log('reset websocket session storage');
        this.store.reset();
    }
    test() {
        setInterval(() => {
            this.saveSubscriptionData(Date.now().toString(), {
                nodeId: 'zjdfkhjkh',
                contextId: 'sfkjklj',
            });
        }, 1000);
    }
}
exports.SessionStore = SessionStore;
//# sourceMappingURL=SessionStore.js.map