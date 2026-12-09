"use strict";
/*
 * Copyright 2023 SpinalCom - www.spinalcom.com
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
exports.spinalGraphUtils = void 0;
/*
 * Copyright 2021 SpinalCom - www.spinalcom.com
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
const spinal_env_viewer_plugin_event_emitter_1 = require("spinal-env-viewer-plugin-event-emitter");
const spinal_model_graph_1 = require("spinal-model-graph");
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
const spinal_model_timeseries_1 = require("spinal-model-timeseries");
const interfaces_1 = require("../interfaces");
const constants_1 = require("../constants");
const spinal_core_connectorjs_1 = require("spinal-core-connectorjs");
const lodash = __importStar(require("lodash"));
const functions_1 = require("./functions");
const relationToExclude = [spinal_model_timeseries_1.SpinalTimeSeries.relationName];
class SpinalGraphUtils {
    constructor() {
        this.nodeBinded = new Map();
        this._listenAddChildEvent();
        this._listenAddChildInContextEvent();
        this._listenRemoveChildEvent();
        this._listenAddChildrenEvent();
    }
    static getInstance() {
        if (!this.instance)
            this.instance = new SpinalGraphUtils();
        return this.instance;
    }
    async init(socketHandler) {
        this.socketHandler = socketHandler;
    }
    async bindNode(data) {
        try {
            // const _eventName = data.eventName || data.node.getId().get();
            const _eventName = data.node?.getId().get();
            // save session data to the database
            // const sessionId = this.socketHandler._getSessionId(data.socket);
            // await this.socketHandler.saveSubscriptionData(sessionId, data.eventName, data.subscription_data);
            // await this.socketHandler.saveSubscriptionData(sessionId, _eventName, data.subscription_data);
            // end save session data
            if (data.socket && _eventName && this.socketHandler) {
                // const subscription_data =
                // data.socket.join(_eventName);
                this.socketHandler._joinRoom(data.socket, data.subscription_data, [_eventName]);
                data.socket.emit(constants_1.SUBSCRIBED, { error: null, eventNames: [_eventName], options: data.options, status: constants_1.OK_STATUS });
            }
            // await this._bindInfoAndElement(data.node, data.context, _eventName, data.options, data.socket);
            await this._bindInfoAndElement(data.node, data.context, _eventName, data.options);
        }
        catch (error) {
            const err_message = error.message;
            console.error(err_message);
        }
    }
    async bindNodeChildren(data) {
        try {
            await this.bindNode(data);
            const subscribeChildScope = data.options?.subscribeChildScope;
            switch (subscribeChildScope) {
                case interfaces_1.IScope.in_context:
                    await this._browseChildInContext(data);
                    break;
                case interfaces_1.IScope.tree_in_context:
                    await this.browseContextTree(data);
                    break;
                case interfaces_1.IScope.not_in_context:
                    await this.browseChildNotInContext(data);
                    break;
                case interfaces_1.IScope.all:
                    await this._browseAllChild(data);
                    break;
                case interfaces_1.IScope.tree_not_in_context:
                    await this.browseTreeNotInContext(data);
                    break;
            }
        }
        catch (error) {
            const err_message = error.message;
            console.error(err_message);
        }
    }
    browseContextTree(data) {
        if (!data.node || !data.context)
            throw new Error("Node and context must be provided to browse context tree");
        data.node.findInContext(data.context, (foundNode) => {
            this._activeEventSender(foundNode);
            const _data = { node: foundNode, context: data.context, options: {}, socket: data.socket, subscription_data: data.subscription_data };
            this.bindNodeChildren(_data);
            return false;
        });
    }
    async browseChildNotInContext(data) {
        if (!data.node)
            throw new Error("Node must be provided to browse child not in context");
        this._activeEventSender(data.node);
        const eventName = data.node.getId().get();
        const relations = this._getRelationNameNotInContext(data.node);
        const relationFiltered = relations.filter((el) => relationToExclude.indexOf(el) !== -1);
        const children = await data.node.getChildren(relationFiltered);
        this._bindNodeChildrenLoop(children, eventName, data);
    }
    async browseTreeNotInContext(data) {
        if (!data.node)
            throw new Error("Node must be provided to browse tree not in context");
        const nodes = await this._getTreeNotInContext(data.node);
        const temp = Object.assign({ context: null }, data);
        for (const n of nodes) {
            const eventName = n.getId().get();
            this._bindNodeChildrenLoop([n], eventName, temp);
        }
    }
    async _browseAllChild(data) {
        if (!data.node)
            throw new Error("Node must be provided to browse all child");
        this._activeEventSender(data.node);
        const eventName = data.node.getId().get();
        const relationNames = this._getRelationNames(data.node);
        const children = await data.node.getChildren(relationNames.filter((el) => relationToExclude.indexOf(el) !== -1));
        const temp = Object.assign({ context: null }, data);
        this._bindNodeChildrenLoop(children, eventName, temp);
    }
    async _browseChildInContext(data) {
        if (!data.node || !data.context)
            throw new Error("Node and context must be provided to browse child in context");
        this._activeEventSender(data.node);
        // const eventName = `${data.context.getId().get()}:${data.node.getId().get()}`;
        const eventName = data.node.getId().get();
        const children = await data.node.getChildrenInContext(data.context);
        this._bindNodeChildrenLoop(children, eventName, data);
    }
    async rebindAllNodes() {
        this._unbindAllNodes();
        const idsIter = this.nodeBinded.keys();
        let item = idsIter.next();
        for (; !item.done; item = idsIter.next()) {
            await this._rebindNode(item.value);
        }
    }
    ///////////////////////////////////////////////////////////////////////////////////////////////////////////
    //                                      PRIVATE                                                          //
    ///////////////////////////////////////////////////////////////////////////////////////////////////////////
    _bindNodeChildrenLoop(children, eventName, data) {
        for (const child of children) {
            const childData = {
                node: child,
                context: data.context,
                options: {},
                eventName,
                socket: data.socket,
                subscription_data: data.subscription_data,
            };
            this.bindNodeChildren(childData);
        }
    }
    async _getTreeNotInContext(start) {
        const nodes = [];
        let queue = [start];
        while (queue.length > 0) {
            const node = queue.pop();
            if (!node)
                continue;
            nodes.push(node);
            const relations = this._getRelationNameNotInContext(node);
            const relationFiltered = relations.filter((el) => relationToExclude.indexOf(el) !== -1);
            const children = await node?.getChildren(relationFiltered);
            queue = queue.concat(children);
        }
        return nodes;
    }
    async _rebindNode(nodeId) {
        const data = this.nodeBinded.get(nodeId);
        if (!data)
            return;
        for (const event in data) {
            if (Object.prototype.hasOwnProperty.call(data, event)) {
                const { server_id, context_id, eventName, options } = data[event];
                const node = spinal_core_connectorjs_1.FileSystem._objects[server_id];
                const context = context_id && spinal_core_connectorjs_1.FileSystem._objects[context_id];
                if (node)
                    await this.bindNode({ node, context, options, eventName });
            }
        }
    }
    _getRelationNameNotInContext(node) {
        const relationKeys = node.children.keys();
        const relations = [];
        for (const key of relationKeys) {
            const relationsMap = node.children[key];
            const relationNames = relationsMap.keys();
            const relationFiltered = relationNames.filter((name) => relationsMap[name].contextIds && relationsMap[name].contextIds.length > 0);
            relations.push(...relationFiltered);
        }
        return relations;
    }
    _getRelationNames(node) {
        const relationKeys = node.children.keys();
        const relations = [];
        for (const key of relationKeys) {
            const relationsMap = node.children[key];
            const relationNames = relationsMap.keys();
            relations.push(...relationNames);
        }
        return relations;
    }
    async _bindInfoAndElement(node, context, eventName, options = {}) {
        const nodeId = node.getId().get();
        let info = node.info;
        let element = await node.getElement(true);
        // callback to send the socket event
        const callbackDebounce = lodash.debounce(async () => {
            if (!this.socketHandler)
                return;
            console.log(`[${info.name.get()}] change has been detected in spinalCore`);
            const socketEventData = await this._getSocketEventData(node, info, element, options);
            await this.socketHandler.sendSocketEvent(node, socketEventData, eventName);
        }, 1000);
        const _temp = this.nodeBinded.get(nodeId);
        // check if the node is already binded
        if (_temp && _temp[eventName]?.bindProcesses?.length > 0) {
            callbackDebounce();
            return;
        }
        // bind info and element
        let infoProcess = info.bind(callbackDebounce, true);
        const processes = [infoProcess];
        if (element) {
            const elementProcess = element.bind(callbackDebounce, true);
            processes.push(elementProcess);
        }
        this._addNodeToBindedNode(node, context, eventName, options, processes);
    }
    _addNodeToBindedNode(node, context, eventName, options, processes) {
        const nodeId = node.getId().get();
        let registered = this.nodeBinded.get(nodeId);
        if (!registered) {
            registered = {};
            this.nodeBinded.set(nodeId, registered);
        }
        let value = registered[eventName];
        if (!value) {
            value = {
                server_id: node._server_id,
                context_id: context?._server_id,
                bindProcesses: [],
                eventName,
                options,
            };
            registered[eventName] = value;
        }
        value.bindProcesses.push(...processes);
        this.nodeBinded.set(nodeId, registered);
    }
    _listenAddChildEvent() {
        spinal_env_viewer_plugin_event_emitter_1.spinalEventEmitter.on(spinal_model_graph_1.ADD_CHILD_EVENT, async ({ nodeId, childId }) => {
            const contextId = undefined;
            const node = await this._callbackListen(nodeId, childId, contextId, nodeId, [interfaces_1.IScope.all, interfaces_1.IScope.not_in_context]);
            if (node instanceof spinal_env_viewer_graph_service_1.SpinalNode && this.socketHandler) {
                let action = { name: constants_1.EVENT_NAMES.addChild, parentId: nodeId, nodeId: childId };
                await this.socketHandler.sendSocketEvent(node, contextId, nodeId, action);
            }
        });
    }
    _listenAddChildInContextEvent() {
        spinal_env_viewer_plugin_event_emitter_1.spinalEventEmitter.on(spinal_model_graph_1.ADD_CHILD_IN_CONTEXT_EVENT, async ({ nodeId, childId, contextId }) => {
            const node = await this._callbackListen(nodeId, childId, contextId, nodeId, [interfaces_1.IScope.all, interfaces_1.IScope.not_in_context]);
            if (node instanceof spinal_env_viewer_graph_service_1.SpinalNode && this.socketHandler) {
                const eventName = `${contextId}:${nodeId}`;
                let action = { name: constants_1.EVENT_NAMES.addChildInContext, parentId: nodeId, nodeId: childId, contextId };
                let updateData = undefined;
                await this.socketHandler.sendSocketEvent(node, updateData, eventName, action);
            }
        });
    }
    _listenRemoveChildEvent() {
        spinal_env_viewer_plugin_event_emitter_1.spinalEventEmitter.on(spinal_model_graph_1.REMOVE_CHILD_EVENT, async ({ nodeId, childId }) => {
            const data = this.nodeBinded.get(nodeId);
            if (!data)
                return;
            const node = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
            const event = nodeId;
            const action = { name: constants_1.EVENT_NAMES.childRemoved, parentId: nodeId, nodeId: childId };
            let updateData = undefined;
            if (this.socketHandler)
                await this.socketHandler.sendSocketEvent(node, updateData, event, action);
        });
    }
    _listenAddChildrenEvent() {
        spinal_env_viewer_plugin_event_emitter_1.spinalEventEmitter.on(spinal_model_graph_1.REMOVE_CHILDREN_EVENT, async ({ nodeId, childrenIds }) => {
            const data = this.nodeBinded.get(nodeId);
            if (!data)
                return;
            const node = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(nodeId);
            const event = nodeId;
            const action = { name: constants_1.EVENT_NAMES.childrenRemoved, parentId: nodeId, nodeIds: childrenIds };
            let updateData = undefined;
            if (this.socketHandler)
                await this.socketHandler.sendSocketEvent(node, updateData, event, action);
        });
    }
    _activeEventSender(node) {
        if (node.info.activeEventSender)
            node.info.activeEventSender.set(true);
        else
            node.info.add_attr({ activeEventSender: true });
    }
    async _findNode(childId, parentId) {
        let node = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(childId);
        if (!node && parentId) {
            const parentNode = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(parentId);
            if (parentNode) {
                const children = await parentNode.getChildren();
                node = children.find((el) => el.getId().get() === childId);
            }
        }
        return node;
    }
    async _callbackListen(nodeId, childId, contextId, eventName, bindTypes) {
        const data = this.nodeBinded.get(nodeId);
        if (!data)
            return;
        const _bindTypes = data.bindTypes;
        const found = bindTypes.find((el) => _bindTypes[el]);
        if (!found)
            return;
        const node = await this._findNode(nodeId, childId);
        if (!(node instanceof spinal_env_viewer_graph_service_1.SpinalNode))
            return;
        const context = contextId && spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(contextId);
        this.bindNode({ node, context, options: {}, eventName });
        return node;
    }
    _unbindAllNodes() {
        this.nodeBinded.forEach((value, key) => {
            this._unbindNode(key);
        });
    }
    _unbindNode(nodeId, eventNames) {
        const data = this.nodeBinded.get(nodeId);
        if (!data)
            return;
        let events = eventNames || Object.keys(data);
        if (!Array.isArray(events))
            events = [events];
        events.forEach((name) => {
            const bindProcesses = data[name].bindProcesses || [];
            while (bindProcesses.length) {
                const process = bindProcesses.pop();
                this._unbindBindProcess(process);
            }
        });
    }
    _unbindBindProcess(process) {
        const models = process._models;
        return models.forEach((el) => el.unbind(process));
    }
    async _getSocketEventData(node, info, element, options) {
        const isTicket = (0, functions_1.isTicketNode)(node?.getType().get());
        let useAttributes = options?.attributes;
        let attributes = {};
        let ticketAttributes = {};
        if (useAttributes || isTicket) {
            attributes = await (0, functions_1._getAttributes)(node);
            ticketAttributes = (0, functions_1.getAndFormatTicketAttributes)(attributes);
        }
        let infoFormatted = info.get();
        if (isTicket)
            infoFormatted = { ...infoFormatted, ...(ticketAttributes || {}) }; // add ticket attributes to info if the node is a ticket
        return {
            dynamicId: node._server_id,
            info: infoFormatted,
            element: element?.get(),
            ...(useAttributes ? { attributes } : {}),
        };
    }
}
exports.spinalGraphUtils = SpinalGraphUtils.getInstance();
//# sourceMappingURL=graphUtils.js.map