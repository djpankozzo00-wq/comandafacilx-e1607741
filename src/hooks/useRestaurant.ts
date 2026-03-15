import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type TableStatus = "livre" | "ocupada" | "aberta";

export interface Establishment {
  id: string;
  name: string;
  password: string;
  active: boolean;
  paid_until: string;
  created_at: string;
}

export interface RestaurantTable {
  id: string;
  table_number: number;
  status: TableStatus;
  establishment_id: string | null;
}

export interface MenuItem {
  id: string;
  name: string;
  price: number;
  category: string;
  available: boolean;
  establishment_id: string | null;
  image_url: string | null;
}

export interface Order {
  id: string;
  table_id: string;
  status: string;
  created_at: string;
  establishment_id: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
}

export function useRealtimeTables(establishmentId?: string) {
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTables = async () => {
    let query = supabase.from("restaurant_tables").select("*").order("table_number");
    if (establishmentId) query = query.eq("establishment_id", establishmentId);
    const { data } = await query;
    if (data) setTables(data as RestaurantTable[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchTables();
    const channel = supabase
      .channel(`tables-rt-${establishmentId || "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "restaurant_tables" }, () => fetchTables())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [establishmentId]);

  return { tables, loading, refetch: fetchTables };
}

export function useRealtimeOrders(establishmentId?: string) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);

  const fetchAll = async () => {
    let query = supabase.from("orders").select("*").neq("status", "fechado");
    if (establishmentId) query = query.eq("establishment_id", establishmentId);
    const { data: ordersData } = await query;
    const currentOrders = (ordersData || []) as Order[];
    setOrders(currentOrders);

    if (currentOrders.length > 0) {
      const orderIds = currentOrders.map((o) => o.id);
      const { data: itemsData } = await supabase
        .from("order_items")
        .select("*")
        .in("order_id", orderIds);
      setOrderItems((itemsData || []) as OrderItem[]);
    } else {
      setOrderItems([]);
    }
  };

  useEffect(() => {
    fetchAll();
    const ch1 = supabase
      .channel(`orders-rt-${establishmentId || "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => fetchAll())
      .subscribe();
    const ch2 = supabase
      .channel(`oitems-rt-${establishmentId || "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "order_items" }, () => fetchAll())
      .subscribe();
    return () => { supabase.removeChannel(ch1); supabase.removeChannel(ch2); };
  }, [establishmentId]);

  return { orders, orderItems, refetchOrders: fetchAll, refetchOrderItems: fetchAll };
}

export function useMenuItems(establishmentId?: string) {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    let query = supabase.from("menu_items").select("*").order("category").order("name");
    if (establishmentId) query = query.eq("establishment_id", establishmentId);
    const { data } = await query;
    if (data) setItems(data as MenuItem[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchItems();
    const channel = supabase
      .channel(`menu-rt-${establishmentId || "all"}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items" }, () => fetchItems())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [establishmentId]);

  return { items, loading, refetch: fetchItems };
}

export function useEstablishments() {
  const [establishments, setEstablishments] = useState<Establishment[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEstablishments = async () => {
    const { data } = await supabase.from("establishments").select("*").order("created_at", { ascending: false });
    if (data) setEstablishments(data as Establishment[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchEstablishments();
    const channel = supabase
      .channel("establishments-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "establishments" }, () => fetchEstablishments())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  return { establishments, loading, refetch: fetchEstablishments };
}

export function isEstablishmentActive(est: Establishment): boolean {
  return est.active && new Date(est.paid_until) > new Date();
}
