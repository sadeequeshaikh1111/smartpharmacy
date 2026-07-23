# Database Overview

Main Tables

users

supplier_master

medicine_master

purchase_master

purchase_details

inventory

sales_master

sales_details

Relationships

Supplier

↓

Purchase Master

↓

Purchase Details

↓

Inventory

↓

Sales

Inventory should always represent the current stock.

Purchase and Sales remain immutable history.
