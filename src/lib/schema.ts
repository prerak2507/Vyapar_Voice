import { z } from "zod";

export const TaskType = z.enum([
  "order",            // ઓર્ડર — goods to send/prepare
  "delivery",         // ડિલિવરી — dispatch instruction
  "payment_reminder", // પેમેન્ટ ઉઘરાણી
  "follow_up",        // ફોલો-અપ / callback
  "general_task",     // anything else
]);

export const PaymentStatus = z.enum(["pending", "partial", "paid", "not_applicable"]);
export const Priority = z.enum(["low", "normal", "high"]);

export const TaskCardSchema = z.object({
  task_type:        TaskType.default("general_task"),
  customer_name:    z.string().default(""),
  customer_phone:   z.string().default(""),
  action:           z.string().default(""),
  item:             z.string().default(""),
  quantity:         z.number().nullable().default(null),
  unit:             z.string().default(""),
  amount:           z.number().nullable().default(null),
  currency:         z.string().default("INR"),
  payment_status:   PaymentStatus.default("not_applicable"),
  due_date:         z.string().nullable().default(null),
  due_date_raw:     z.string().default(""),
  next_action:      z.string().default(""),
  priority:         Priority.default("normal"),
  notes:            z.string().default(""),
  confidence:       z.number().min(0).max(1).default(0.5),
});

export type TaskCard = z.infer<typeof TaskCardSchema>;
export type TaskTypeEnum = z.infer<typeof TaskType>;
export type PaymentStatusEnum = z.infer<typeof PaymentStatus>;
export type PriorityEnum = z.infer<typeof Priority>;

export function emptyCard(): TaskCard {
  return {
    task_type: "general_task",
    customer_name: "",
    customer_phone: "",
    action: "",
    item: "",
    quantity: null,
    unit: "",
    amount: null,
    currency: "INR",
    payment_status: "not_applicable",
    due_date: null,
    due_date_raw: "",
    next_action: "",
    priority: "normal",
    notes: "",
    confidence: 1.0,
  };
}
