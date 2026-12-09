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
Object.defineProperty(exports, "__esModule", { value: true });
exports.Middleware = void 0;
const spinal_core_connectorjs_1 = require("spinal-core-connectorjs");
const config_1 = require("./config");
const spinal_model_graph_1 = require("spinal-model-graph");
const spinal_env_viewer_graph_service_1 = require("spinal-env-viewer-graph-service");
class Middleware {
    constructor(connect, argConfig) {
        this.config = config_1.config;
        if (argConfig)
            this.config = argConfig;
        if (connect) {
            this.conn = connect;
        }
        else {
            const protocol = this.config.spinalConnector.protocol ? this.config.spinalConnector.protocol : "http";
            const host = this.config.spinalConnector.host + (this.config.spinalConnector.port ? `:${this.config.spinalConnector.port}` : "");
            const login = `${this.config.spinalConnector.user}:${this.config.spinalConnector.password}`;
            const connect_opt = `${protocol}://${login}@${host}/`;
            this.conn = spinal_core_connectorjs_1.spinalCore.connect(connect_opt);
            this.iteratorGraph = this.geneGraph();
        }
    }
    async *geneGraph() {
        const init = new Promise((resolve, reject) => {
            spinal_core_connectorjs_1.spinalCore.load(this.conn, this.config.file.path, (graph) => {
                resolve(graph);
            }, () => {
                console.error(`File does not exist in location ${config_1.config.file.path}`);
                reject();
            });
        });
        const graph = await init;
        while (true) {
            yield graph;
        }
    }
    async getNode(nodeId, contextId) {
        if (!isNaN(Number(nodeId))) {
            const node = await this.getNodeWithServerId(nodeId);
            if (node && node instanceof spinal_model_graph_1.SpinalNode)
                spinal_env_viewer_graph_service_1.SpinalGraphService._addNode(node);
            return node;
        }
        return this.getNodeWithStaticId(nodeId.toString(), contextId);
    }
    getNodeWithServerId(server_id) {
        return new Promise((resolve) => {
            if (typeof spinal_core_connectorjs_1.FileSystem._objects[server_id] !== "undefined") {
                return resolve(spinal_core_connectorjs_1.FileSystem._objects[server_id]);
            }
            this.conn.load_ptr(server_id, (node) => {
                resolve(node);
            });
        });
    }
    async getNodeWithStaticId(nodeId, contextId) {
        if (nodeId === contextId) {
            return this.getContext(nodeId);
        }
        if (!contextId)
            throw new Error("ContextId is required when nodeId is not a static id");
        const context = await this.getContext(contextId);
        if (!(context instanceof spinal_model_graph_1.SpinalContext))
            throw new Error("Context not found");
        const found = await context.findInContext(context, (node, stop) => {
            if (node.getId().get() === nodeId) {
                spinal_env_viewer_graph_service_1.SpinalGraphService._addNode(node);
                if (stop)
                    stop();
                return true;
            }
            return false;
        });
        return Array.isArray(found) ? found[0] : found;
    }
    async getGraph() {
        if (!this.iteratorGraph)
            return;
        const g = await this.iteratorGraph.next();
        return g.value;
    }
    async getProfileGraph() {
        return this.getGraph();
    }
    async getContext(contextId) {
        if (typeof contextId === "undefined")
            return;
        let context = spinal_env_viewer_graph_service_1.SpinalGraphService.getRealNode(contextId.toString());
        if (context)
            return context;
        context = spinal_core_connectorjs_1.FileSystem._objects[Number(contextId)];
        if (context)
            return context;
        const graph = await this.getGraph();
        if (!graph)
            return;
        const contexts = await graph.getChildren();
        for (const ctx of contexts) {
            if (ctx.getId().get() === contextId || ctx._server_id == contextId) {
                spinal_env_viewer_graph_service_1.SpinalGraphService._addNode(ctx);
                return ctx;
            }
        }
    }
}
exports.Middleware = Middleware;
//# sourceMappingURL=Middleware.js.map