"use client";

import React, { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import {
  Server,
  Database,
  Cloud,
  Globe,
  HardDrive,
  Cpu,
  Layers,
  Shield,
  Activity,
  Key,
  X,
  Info,
} from "lucide-react";

const SERVICE_ICONS: Record<string, React.ReactNode> = {
  route53: <Globe className="w-5 h-5 text-blue-400" />,
  cloudfront: <Cloud className="w-5 h-5 text-purple-400" />,
  s3: <HardDrive className="w-5 h-5 text-emerald-400" />,
  ec2: <Server className="w-5 h-5 text-amber-400" />,
  lambda: <Cpu className="w-5 h-5 text-amber-500" />,
  elb: <Layers className="w-5 h-5 text-cyan-400" />,
  autoscaling: <Layers className="w-5 h-5 text-amber-300" />,
  rds: <Database className="w-5 h-5 text-blue-500" />,
  dynamodb: <Database className="w-5 h-5 text-cyan-500" />,
  iam: <Key className="w-5 h-5 text-rose-400" />,
  cloudwatch: <Activity className="w-5 h-5 text-pink-400" />,
  waf: <Shield className="w-5 h-5 text-purple-500" />,
};

const SERVICE_COLORS: Record<string, string> = {
  route53: "border-blue-500/40 bg-blue-950/40",
  cloudfront: "border-purple-500/40 bg-purple-950/40",
  s3: "border-emerald-500/40 bg-emerald-950/40",
  ec2: "border-amber-500/40 bg-amber-950/40",
  lambda: "border-amber-500/40 bg-amber-950/40",
  elb: "border-cyan-500/40 bg-cyan-950/40",
  autoscaling: "border-amber-400/40 bg-amber-950/30",
  rds: "border-blue-500/40 bg-blue-950/40",
  dynamodb: "border-cyan-500/40 bg-cyan-950/40",
  iam: "border-rose-500/40 bg-rose-950/40",
  cloudwatch: "border-pink-500/40 bg-pink-950/40",
  waf: "border-purple-500/40 bg-purple-950/40",
};

export const ServiceNode = memo(({ id, data, selected }: any) => {
  const serviceId = data?.serviceId || "ec2";
  const icon = SERVICE_ICONS[serviceId] || <Server className="w-5 h-5 text-gray-400" />;
  const styleColor = SERVICE_COLORS[serviceId] || "border-gray-700 bg-gray-900";

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data?.onDelete) {
      data.onDelete(id);
    }
  };

  const handleInfo = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (data?.onShowInfo) {
      data.onShowInfo(serviceId);
    }
  };

  return (
    <div
      className={`group relative px-3 py-2.5 rounded-lg border shadow-xl min-w-[170px] max-w-[210px] transition duration-150 ${styleColor} ${
        selected ? "ring-2 ring-emerald-400 border-emerald-400 scale-105" : "hover:border-gray-500"
      }`}
    >
      {/* 4 Multi-Directional Connection Handles */}
      <Handle
        type="source"
        position={Position.Top}
        id="top"
        className="!w-3 !h-3 !bg-emerald-400 !border-2 !border-[#0B0F17] hover:!scale-125 hover:!bg-emerald-300 transition-transform shadow"
        title="Connect Top"
      />
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!w-3 !h-3 !bg-emerald-400 !border-2 !border-[#0B0F17] hover:!scale-125 hover:!bg-emerald-300 transition-transform shadow"
        title="Connect Right"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!w-3 !h-3 !bg-emerald-400 !border-2 !border-[#0B0F17] hover:!scale-125 hover:!bg-emerald-300 transition-transform shadow"
        title="Connect Bottom"
      />
      <Handle
        type="source"
        position={Position.Left}
        id="left"
        className="!w-3 !h-3 !bg-emerald-400 !border-2 !border-[#0B0F17] hover:!scale-125 hover:!bg-emerald-300 transition-transform shadow"
        title="Connect Left"
      />

      {/* Action Buttons: Delete and Info */}
      <div className="absolute -top-2.5 -right-2.5 flex items-center space-x-1 z-20">
        <button
          type="button"
          onClick={handleInfo}
          className="w-5 h-5 rounded-full bg-gray-800 hover:bg-cyan-500 text-gray-300 hover:text-black border border-gray-600 flex items-center justify-center shadow transition text-[10px]"
          title="Service details & architecture tips"
          aria-label="Service Info"
        >
          <Info className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={handleDelete}
          className="w-5 h-5 rounded-full bg-gray-800 hover:bg-rose-500 text-gray-300 hover:text-white border border-gray-600 flex items-center justify-center shadow transition text-[10px]"
          title="Delete service from canvas"
          aria-label="Delete service"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div className="flex items-center space-x-2.5">
        <div className="p-1.5 rounded bg-black/40 flex-shrink-0">{icon}</div>
        <div className="overflow-hidden pr-2">
          <div className="text-[10px] font-mono text-gray-400 uppercase tracking-tight truncate">
            {data?.category || "Service"}
          </div>
          <div className="text-xs font-bold text-white tracking-tight truncate">
            {data?.label}
          </div>
        </div>
      </div>
    </div>
  );
});

ServiceNode.displayName = "ServiceNode";
