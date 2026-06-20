import { useState } from "react";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import { Outlet } from "react-router-dom";

export default function MainLayout() {

    const [collapsed, setCollapsed] = useState(false);

    return (

        <div style={{ display: "flex" }}>

            <Sidebar collapsed={collapsed} />

            <div style={{ flex: 1 }}>

                <Navbar
                    collapsed={collapsed}
                    setCollapsed={setCollapsed}
                />

                <div style={{ padding: "20px" }}>
                    <Outlet />
                </div>

            </div>

        </div>

    );

}