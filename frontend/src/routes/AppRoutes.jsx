import { BrowserRouter, Routes, Route } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";

import Dashboard from "../pages/Dashboard";
import Inventory from "../pages/Inventory";
import Sales from "../pages/Sales";
import Purchases from "../pages/Purchases";
import Reports from "../pages/Reports";
import Users from "../pages/Users";

export default function AppRoutes() {

    return (

        <BrowserRouter>

            <Routes>

                <Route element={<MainLayout />}>

                    <Route path="/" element={<Dashboard />} />

                    <Route path="/inventory" element={<Inventory />} />

                    <Route path="/sales" element={<Sales />} />

                    <Route path="/purchases" element={<Purchases />} />

                    <Route path="/reports" element={<Reports />} />

                    <Route path="/users" element={<Users />} />

                </Route>

            </Routes>

        </BrowserRouter>

    );
}