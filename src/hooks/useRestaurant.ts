import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type TableStatus = "livre" | "ocupada" | "aberta";

export interface RestaurantTable {
  id: string;
  table_number: number;
  status: TableStatus;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  available: boolean;
}

export interface Order {
  id: string;
  table_id: string;
  status: string;
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
}

export function useRealtimeTables() {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTables = async () => {
    const { data } = await supabase
      .from("restaurant_tables")
      .select("*")
      .order("table_number");
    if (data) setTables(data as RestaurantTable[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchTables();

    const channel = supabase
      .channel("tables-realtime")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "restaurant_tables" },
        () => fetchTables()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return { tables, loading, refetch: fetchTables };
}

export function useRealtimeOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const fetchOrders = async () => {
    const { data } = await supabase
      .from("orders")
      .select("*")
      .eq("status", "ativo");
    if (data) setOrders(data as Order[]);
  };

  const fetchOrderItems = async () => {
    const { data } = await supabase.from("order_items").select("*");
    if (data) setOrderItems(data as OrderItem[]);
  };

  useEffect(() => {
    fetchOrders();
    fetchOrderItems();

    const ch1 = supabase
      .channel("orders-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => {
        fetchOrders();
        fetchOrderItems();
      })
      .subscribe();

    const ch2 = supabase
      .channel("order-items-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => {
        fetchOrderItems();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(ch1);
      supabase.removeChannel(ch2);
    };
  }, []);

  return { orders, orderItems, refetchOrders: fetchOrders, refetchOrderItems: fetchOrderItems };
}

export function useMenuItems() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    const { data } = await supabase
      .from("menu_items")
      .select("*")
      .order("category")
      .order("name");
    if (data) setItems(data as MenuItem[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();

    const channel = supabase
      .channel("menu-realtime")
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => fetchItems())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  return { items, loading, refetch: fetchItems };
}
