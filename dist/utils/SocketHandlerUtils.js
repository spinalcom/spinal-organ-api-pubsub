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
exports.getPortValid = getPortValid;
exports.checkAndFormatIds = checkAndFormatIds;
exports.checkAndFormatNodeData = checkAndFormatNodeData;
exports._formatNode = _formatNode;
const interfaces_1 = require("../interfaces");
const constants_1 = require("../constants");
const spinal_model_graph_1 = require("spinal-model-graph");
const lodash = __importStar(require("lodash"));
const net = require("net");
async function getPortValid(port = 1) {
    let validPort = port;
    let success = false;
    do {
        success = await checkPortAvailability(validPort);
        if (!success) {
            validPort++;
        }
    } while (!success);
    return validPort;
}
function checkPortAvailability(port) {
    return new Promise((resolve) => {
        const server = net.createServer();
        server.once("error", () => resolve(false));
        server.once("listening", () => {
            server.close();
            resolve(true); // Le port est disponible
        });
        server.listen(port);
    });
}
async function checkAndFormatIds(socket, spinalIOMiddleware, nodeIds, options) {
    const idsFormatted = _structureDataFunc(nodeIds, options);
    const nodes = await _getNodes(socket, spinalIOMiddleware, idsFormatted);
    return _removeDuplicate(nodes);
}
function checkAndFormatNodeData(nodeData) {
    const { node, contextNode, error: _error, nodeId, contextId, options } = nodeData;
    if (!node)
        return { error: _error || `the node ${nodeId} is not found`, nodeId, status: constants_1.NOK_STATUS, node, contextNode };
    let error = _error || _checkError({ nodeId, contextId }, node, contextNode, options);
    if (error)
        return { error, nodeId, status: constants_1.NOK_STATUS, node, contextNode };
    let roomId = node.getId().get();
    return { error: error || "", nodeId, status: constants_1.OK_STATUS, eventNames: [roomId], options, node, contextNode };
}
async function _formatNode(node, model) {
    if (model) {
        return {
            dynamicId: model?.dynamicId || node._server_id,
            info: model.info,
            element: model.element,
            ...(model.attributes ? { attributes: model.attributes } : {}),
        };
    }
    const info = node.info;
    const element = await node.getElement(true);
    return { dynamicId: node._server_id, info: info.get(), element: element && element.get() };
}
/////////////////////////////////////////////////////////
//                  PRIVATES                           //
/////////////////////////////////////////////////////////
function _structureDataFunc(ids, options) {
    ids = lodash.flattenDeep(ids);
    return ids.map((id) => ({
        ..._formatId(id),
        options: options || _getOptions(id),
    }));
}
function _getNodes(socket, spinalMiddleware, ids) {
    const promises = ids.map(async ({ nodeId, contextId, options }) => {
        const res = {
            subscription_data: { nodeId, contextId },
            nodeId,
            contextId,
            node: undefined,
            contextNode: undefined,
            options,
            error: undefined,
        };
        try {
            res.contextNode = await spinalMiddleware.getContext(contextId, socket);
            res.node = await spinalMiddleware.getNode(nodeId, contextId, socket);
        }
        catch (error) {
            res.error = error.message;
        }
        return res;
    });
    return Promise.all(promises);
}
function _formatId(id) {
    let node = { nodeId: "", contextId: undefined };
    if (typeof id === "string") {
        const [contextId, nodeId] = id.split("/");
        if (contextId && nodeId) {
            node.nodeId = nodeId;
            node.contextId = contextId;
        }
        else if (contextId && !nodeId) {
            node.nodeId = contextId;
        }
    }
    else if (typeof id === "number") {
        node.nodeId = id;
    }
    else if (typeof id === "object") {
        node = id;
    }
    return node;
}
function _getOptions(id) {
    if (typeof id === "string" || typeof id === "number")
        return { subscribeChildren: false };
    if (id.options)
        return id.options;
    return { subscribeChildren: false };
}
function _removeDuplicate(nodes) {
    const obj = {};
    for (const item of nodes) {
        const { node, contextNode, options, nodeId } = item;
        const id = _getKey(node, contextNode, options);
        obj[id] = item;
    }
    return Array.from(Object.values(obj));
}
function _getKey(node, context, options) {
    // join all values with underscore to create a unique key for the subscription
    //(don't remove undefined or null values because they are important to differentiate between different subscriptions)
    return `${node?._server_id}_${context?._server_id}_${options?.subscribeChildScope}_${options?.subscribeChildren}`;
    // // remove undefined and null values and join with underscore
    // const ids = [node?._server_id, context?._server_id, options?.subscribeChildScope, options?.subscribeChildren];
    // return ids.filter(id => id !== undefined && id !== null).join('_');
}
function _checkError(ids, node, context, options) {
    if (!node || !(node instanceof spinal_model_graph_1.SpinalNode)) {
        return !node ? `${ids.nodeId} is not found` : `${ids.nodeId} must be a spinalNode, SpinalContext`;
    }
    // if the subscription is for children in context, we need to check if the context is valid
    if (options?.subscribeChildScope && [interfaces_1.IScope.in_context, interfaces_1.IScope.tree_in_context].includes(options.subscribeChildScope)) {
        const contextError = _checkContextError(ids.contextId, context);
        if (contextError)
            return contextError;
    }
    // if(options?.subscribeChildren && options?.)
    // if (options?.subscribeChildren && options?.subscribeChildScope !== undefined && [IScope.in_context, IScope.tree_in_context].includes(options.subscribeChildScope))
    //   return _checkContextError(ids.contextId, context);
}
function _checkContextError(contextId, context) {
    if (context instanceof spinal_model_graph_1.SpinalContext)
        return;
    let error, subString;
    if (!contextId)
        subString = `you did not specify the context id`;
    else
        subString = `${contextId} is no node found for context id`;
    error = `You try to subscribe some data in context but, ${subString}`;
    return error;
}
//# sourceMappingURL=SocketHandlerUtils.js.map